import { AppState, Flashcard, QuizQuestion, TutorMessage } from '../types';
import { getCourseMastery, getPriorityScore } from './storage';
import { daysUntil } from './dates';
import { callProviderChat, ChatTurn, getActiveProviderConfig, isStaticOnlyHost } from './aiProviders';
import { OPEN_STUDY_RESOURCES } from '../data/resources';

export interface TutorReply {
  content: string;
  source: string;
  isError?: boolean;
}

function buildSystemContext(state: AppState): string {
  const { school, major, grade, studentName } = state.settings;
  const profileLine = [school, major, grade].filter((x) => x && !x.includes('点击编辑')).join(' · ');

  const courseSummary = state.courses
    .map(
      (c) =>
        `- ${c.name}（${c.credits}学分，距考试${daysUntil(c.examDate)}天，掌握度${getCourseMastery(c)}%，优先级${getPriorityScore(c)}）`,
    )
    .join('\n');

  const unresolvedMistakes = state.mistakes
    .filter((m) => !m.resolved)
    .slice(0, 5)
    .map((m) => `- [${m.cause}] ${m.prompt}（正确答案：${m.correctAnswer}）`)
    .join('\n');

  return `你是「拾光研习 · Scholia」的全能大学生期末备考 AI 导师。
你能够回答**任何学科、任何问题**（数学、物理、计算机、英语、人文社科、编程、写作、复习策略、心理调适、生活通识等都可以）。
如果学生问题与他的课程或错题相关，请优先结合他的进度给出针对性指导；如果是一般问题，请直接全面、准确、清晰地解答，不要局限于网站内已有词条。
输出格式要求：使用清晰易读的中文与简洁 Markdown，数学公式使用 LaTeX（行内 $...$，独立公式 $$...$$）。

学生档案：${studentName}${profileLine ? `（${profileLine}）` : ''}
当前备考课程：
${courseSummary || '（尚未录入课程）'}
未攻克错题摘录：
${unresolvedMistakes || '（暂无未攻克错题）'}`;
}

function buildConversationTurns(existing: TutorMessage[], latestQuestion: string): ChatTurn[] {
  const realHistory = existing
    .filter((m) => !m.id.startsWith('tm-1') && !m.content.startsWith('（调用失败'))
    .slice(-10)
    .map((m) => ({
      role: m.role,
      content: m.content,
    }));
  return [...realHistory, { role: 'user', content: latestQuestion }];
}

function localFallbackReply(question: string, state: AppState): TutorReply {
  const q = question.toLowerCase();

  // Plan request
  if (q.includes('计划') || q.includes('怎么排') || q.includes('优先级') || q.includes('先复习')) {
    const ranked = [...state.courses].sort((a, b) => getPriorityScore(b) - getPriorityScore(a));
    if (ranked.length === 0) {
      return {
        source: 'local-index',
        content: '你还没有添加考试科目。请先去「课程与考纲」添加科目和考试日期，我会按 `学分 × (100 - 掌握度) ÷ 距考天数` 自动生成今日优先级。',
      };
    }
    const lines = ranked.map((c, idx) => {
      const m = getCourseMastery(c);
      const d = daysUntil(c.examDate);
      const share = idx === 0 ? '40%' : idx === 1 ? '28%' : idx === 2 ? '18%' : '14%';
      return `${idx + 1}. **${c.name}** — 距考试 **${d} 天** · 掌握度 **${m}%** · 建议今日占比 **${share}**\n   下一步：重点攻克「${c.chapters.find((ch) => ch.mastery !== 'mastered')?.title ?? '综合真题模拟'}」`;
    });
    return {
      source: 'local-index',
      content: `根据 \`学分 × (100 - 掌握度) ÷ 距考试天数\`，为你生成的 **今日动态冲刺优先级**：\n\n${lines.join('\n\n')}\n\n> 填入任意大模型 API Key（如 \`gemini-3.5-flash\` / \`glm-4-flash\` / \`deepseek-chat\`）即可获得按你时间表定制的任意学科逐题解答！`,
    };
  }

  // Mistakes review
  if (q.includes('错题') || q.includes('薄弱')) {
    const open = state.mistakes.filter((m) => !m.resolved);
    if (open.length === 0) {
      return {
        source: 'local-index',
        content: '当前错题本没有未攻克题目，建议去「全真自测」抽一组随机题巩固手感。',
      };
    }
    const items = open
      .slice(0, 4)
      .map(
        (m, i) =>
          `${i + 1}. **【${m.cause}】** ${m.prompt}\n   正确：${m.correctAnswer}\n   提示：${m.reflection || m.explanation}`,
      )
      .join('\n\n');
    return {
      source: 'local-index',
      content: `当前共检测到 **${open.length} 道未攻克错题**，建议优先复盘：\n\n${items}`,
    };
  }

  // Broad local keyword scoring across ALL local entities (formulas, flashcards, courses, chapters, quiz questions, resources)
  const cleanQ = q.replace(/[？?！!，,。.、；;：:（）()“”"']/g, ' ');
  const rawTokens = cleanQ.split(/\s+/).filter((t) => t.length >= 2);
  // Extract 2-char Chinese n-grams so continuous sentences match chapters/notes/questions smoothly
  const zhChunks = cleanQ.match(/[\u4e00-\u9fa5]{2,}/g) ?? [];
  const bigrams: string[] = [];
  for (const chunk of zhChunks) {
    for (let i = 0; i < chunk.length - 1; i++) {
      const bg = chunk.slice(i, i + 2);
      if (!['什么', '怎么', '如何', '哪些', '一下', '可以', '请问', '帮我', '关于', '这个', '那个', '为什么', '是不是', '能否'].includes(bg)) {
        bigrams.push(bg);
      }
    }
  }
  const tokens = Array.from(new Set([...rawTokens, ...bigrams])).slice(0, 18);

  const scoreHay = (hay: string) => {
    const low = hay.toLowerCase();
    let score = 0;
    for (const t of rawTokens) if (low.includes(t)) score += 4;
    for (const b of bigrams) if (low.includes(b)) score += 1;
    return score;
  };

  const formulaHits = state.formulas
    .map((f) => ({ f, s: scoreHay(`${f.title} ${f.category} ${f.mnemonic ?? ''} ${f.trap ?? ''} ${f.condition ?? ''}`) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 3);

  const cardHits = state.flashcards
    .map((c) => ({ c, s: scoreHay(`${c.chapterTitle} ${c.front} ${c.back} ${c.hint ?? ''}`) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);

  const chapterHits = state.courses
    .flatMap((course) =>
      course.chapters.map((ch) => ({
        course,
        ch,
        s: scoreHay(`${course.name} ${course.shortName} ${ch.title} ${ch.summary} ${ch.keyPoints.join(' ')} ${ch.notes}`),
      })),
    )
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);

  const resourceHits = OPEN_STUDY_RESOURCES
    .map((r) => ({ r, s: scoreHay(`${r.title} ${r.category} ${r.description} ${r.highlights.join(' ')}`) }))
    .filter((x) => x.s >= 2)
    .sort((a, b) => b.s - a.s)
    .slice(0, 2);

  const parts: string[] = [];
  if (formulaHits.length > 0) {
    parts.push(
      '**命中公式库：**\n' +
        formulaHits
          .map(
            ({ f }) =>
              `• **${f.title}**（${f.category}）\n$$${f.latex}$$\n${f.trap ? `⚠ 易错：${f.trap}` : f.mnemonic ? `💡 口诀：${f.mnemonic}` : ''}`,
          )
          .join('\n\n'),
    );
  }
  if (chapterHits.length > 0) {
    parts.push(
      '**相关考纲与笔记：**\n' +
        chapterHits
          .map(({ course, ch }) => `• **${course.shortName} · ${ch.title}**：${ch.summary}${ch.notes ? `\n  笔记：${ch.notes}` : ''}`)
          .join('\n'),
    );
  }
  if (cardHits.length > 0) {
    parts.push(
      '**相关闪卡：**\n' +
        cardHits.map(({ c }) => `• **问：** ${c.front}\n**答：** ${c.back}`).join('\n\n'),
    );
  }
  if (resourceHits.length > 0) {
    parts.push(
      '**相关开源资料：**\n' +
        resourceHits.map(({ r }) => `• **${r.title}**（${r.repo}）— ${r.description}`).join('\n'),
    );
  }

  if (parts.length > 0) {
    return {
      source: 'local-index',
      content:
        parts.join('\n\n') +
        '\n\n---\n*（当前未连接实时大模型 API，以上为本地资料检索结果；在页面上方填入 **Gemini 3.5 Flash / DeepSeek / 智谱 GLM** 的 API Key 后，即可回答任何开放问题并支持多轮追问。）*',
    };
  }

  const hintText = tokens.length > 0 ? `「${question}」` : '该问题';
  return {
    source: 'local-index',
    content: `当前处于 **离线本地检索模式**（尚未填入大模型 API Key），本地笔记库中没有直接收录 ${hintText} 的条目。\n\n要让 AI 导师 **像 ChatGPT / Gemini 一样回答任意问题、分步推导题目并支持连续追问**，只需在上方选一个平台填入 API Key（仅存本机浏览器）：\n\n• **Google Gemini**：推荐 \`gemini-3.5-flash\`（稳定快速）、\`gemini-3.8-flash\` 或 \`gemini-helium\`\n• **智谱 GLM**：推荐 \`glm-4-flash\`（国内直连且有免费额度）\n• **DeepSeek / GPT / Qwen**：点上方按钮一键跳转对应官网复制 Key`,
  };
}

export async function askTutor(question: string, state: AppState): Promise<TutorReply> {
  const systemInstruction = buildSystemContext(state);
  const { spec, config } = getActiveProviderConfig(state.settings);
  const history = buildConversationTurns(state.tutorMessages, question);
  const hasLocalKey = Boolean(config.apiKey.trim());
  const canCallWithoutKey =
    spec.id === 'custom' && (config.baseUrl ?? '').includes('localhost');

  // 1. Always prefer live direct browser call when user has provided their own API Key!
  // This prevents stale `useWorkerProxy: true` from throwing HTTP 405 on static GitHub Pages.
  if (hasLocalKey || canCallWithoutKey) {
    try {
      const result = await callProviderChat(spec, config, systemInstruction, history);
      const fallbackNote = result.fellBackFrom
        ? `\n\n---\n*（提示：你选择的 \`${result.fellBackFrom}\` 暂不可用，已自动切换至 \`${result.usedModel}\` 完成回答）*`
        : '';
      return {
        content: result.text + fallbackNote,
        source: `${spec.shortName.toUpperCase()} · ${result.usedModel}`,
      };
    } catch (err) {
      const msg = err instanceof Error ? err.message : '未知错误';
      return {
        source: 'ERROR',
        isError: true,
        content: `**${spec.name} 调用失败**\n\n错误信息：\`${msg}\`\n\n排查建议：\n1. 若提示 **404 / Model not found**：点「设置 → 拉取可用模型」查看你账号实际开通的最新模型 ID，或切换至 \`gemini-3.5-flash\`；\n2. 若提示 **401 / 403**：请检查 API Key 是否复制完整、是否有余额；\n3. 若提示 **Failed to fetch**：可能是浏览器跨域 (CORS) 或网络限制，可改用支持直连的 **Gemini 3.5 Flash / 智谱 GLM-5.3-Flash**。`,
      };
    }
  }

  // 2. Only try Cloudflare Worker proxy when there is NO local key AND host is not static-only (*.github.io / localhost)
  if (state.settings.useWorkerProxy && spec.id === 'gemini' && !isStaticOnlyHost()) {
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: question,
          systemInstruction,
          model: config.model || 'gemini-3.5-flash',
        }),
      });
      if (!res.ok) {
        throw new Error(`HTTP ${res.status}`);
      }
      const data = (await res.json()) as { text?: string };
      if (!data.text) throw new Error('Worker 返回空内容');
      return { content: data.text, source: 'worker-proxy' };
    } catch (err) {
      return {
        source: 'ERROR',
        isError: true,
        content: `Cloudflare Worker \`/api/tutor\` 调用失败：${err instanceof Error ? err.message : '网络错误'}。\n\n请检查 Worker 是否已部署并配置 \`GEMINI_API_KEY\`，或者直接粘贴 API Key 走直连模式。`,
      };
    }
  }

  // 3. Honest offline knowledge-base lookup when no key is configured yet
  return localFallbackReply(question, state);
}

/**
 * Offline deterministic note-to-flashcard parser for Q/A lines.
 */
export function parseNotesToFlashcards(
  raw: string,
  courseId: string,
  chapterTitle: string,
): Flashcard[] {
  const lines = raw
    .split(/\n+/)
    .map((l) => l.trim().replace(/^[-*•\d.]+\s*/, ''))
    .filter(Boolean);

  const cards: Flashcard[] = [];
  const now = Date.now();

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const match = line.split(/[:：]\s*|=>|->|\t/);
    if (match.length >= 2) {
      const front = match[0].trim();
      const back = match.slice(1).join('：').trim();
      if (front && back) {
        cards.push({
          id: `fc-gen-${now}-${i}`,
          courseId,
          chapterTitle: chapterTitle || 'AI 笔记导入',
          front,
          back,
          difficulty: 'core',
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          dueAt: now,
        });
      }
    } else if (line.includes('？') || line.includes('?')) {
      const next = lines[i + 1];
      if (next) {
        cards.push({
          id: `fc-gen-${now}-${i}`,
          courseId,
          chapterTitle: chapterTitle || 'AI 笔记导入',
          front: line,
          back: next,
          difficulty: 'core',
          repetitions: 0,
          intervalDays: 0,
          easeFactor: 2.5,
          dueAt: now,
        });
        i += 1;
      }
    }
  }

  return cards;
}

export function buildNotePromptForExternalAI(courseName: string, notes: string): string {
  return `请作为大学「${courseName}」期末命题老师，基于以下课堂笔记提取 5 张高质量问答闪卡与 3 道单选易错题。
数学公式请用 $...$ 包裹，输出格式如下（每行一张闪卡，用冒号分隔）：
问题1：答案1
问题2：答案2

笔记内容：
${notes || '（在此粘贴你的课堂笔记 / PPT 要点）'}`;
}

export function makeQuickQuizFromFlashcards(cards: Flashcard[]): QuizQuestion[] {
  return cards.slice(0, 6).map((c, idx) => ({
    id: `q-fc-${Date.now()}-${idx}`,
    courseId: c.courseId,
    chapterTitle: c.chapterTitle,
    type: 'short',
    prompt: c.front,
    answerText: c.back,
    explanation: c.hint ? `提示：${c.hint}` : '对照答案检查核心关键词与公式条件。',
    difficulty: c.difficulty === 'trap' ? '进阶' : '基础',
  }));
}
