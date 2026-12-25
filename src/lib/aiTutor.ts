import { AppState, Flashcard, QuizQuestion } from '../types';
import { getCourseMastery, getPriorityScore } from './storage';
import { daysUntil } from './dates';

export interface TutorReply {
  content: string;
  source: 'gemini-live' | 'worker-proxy' | 'local-index';
}

function buildSystemContext(state: AppState): string {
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

  return `你是「拾光研习 · Scholia」的大学生期末复习 AI 助教。
请用清晰、鼓励、严谨、结构化的中文回答；数学公式使用 LaTeX（行内 $...$，独立公式 $$...$$）。
当前学生备考概况：
${courseSummary}
未攻克错题摘录：
${unresolvedMistakes || '暂无未攻克错题'}
回答尽量直击考点、给出易错陷阱和可立即执行的下一步练习。`;
}

function localFallbackReply(question: string, state: AppState): TutorReply {
  const q = question.toLowerCase();

  // Plan request
  if (q.includes('计划') || q.includes('怎么排') || q.includes('优先级') || q.includes('先复习')) {
    const ranked = [...state.courses].sort((a, b) => getPriorityScore(b) - getPriorityScore(a));
    const lines = ranked.map((c, idx) => {
      const m = getCourseMastery(c);
      const d = daysUntil(c.examDate);
      const share = idx === 0 ? '40%' : idx === 1 ? '28%' : idx === 2 ? '18%' : '14%';
      return `${idx + 1}. **${c.name}** — 距考试 **${d} 天** · 掌握度 **${m}%** · 建议今日占比 **${share}**\n   下一步：重点攻克「${c.chapters.find((ch) => ch.mastery !== 'mastered')?.title ?? '综合真题模拟'}」`;
    });
    return {
      source: 'local-index',
      content: `根据 \`学分 × (100 - 掌握度) ÷ 距考试天数\`，为你生成的 **今日动态冲刺优先级**：\n\n${lines.join('\n\n')}\n\n> 建议把最难的 **${ranked[0]?.shortName ?? '高数'}** 放在精力最好的前两个 50 分钟深度心流时段，睡前 20 分钟只刷 **SM-2 到期闪卡**。`,
    };
  }

  // Mistakes review
  if (q.includes('错题') || q.includes('薄弱')) {
    const open = state.mistakes.filter((m) => !m.resolved);
    if (open.length === 0) {
      return {
        source: 'local-index',
        content: '太棒了！当前错题本没有未攻克题目，建议去「全真自测」抽一组随机题巩固手感。',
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

  // Search formulas & flashcards by domain terms + Chinese bigrams so full natural sentences match cleanly
  const DOMAIN_TERMS = [
    '泰勒', '展开', '极限', '等价无穷小', '无穷小', '洛必达', '中值定理', '罗尔', '拉格朗日',
    '反常积分', '瑕积分', '点火', 'walli', '分部积分', '变限积分', '莱布尼茨', '微分方程',
    '特解', '特征方程', '伴随矩阵', '伴随', '行列式', '正定', '特征值', '迹', '二次型',
    '相似', '合同', '矩阵', '秩', '方程组', '基础解系', '二叉树', '叶子', 'avl', 'kmp',
    '哈夫曼', '排序', '稳定', '快排', '堆排', '主定理', 'master', 'dijkstra', 'floyd',
    'prim', 'kruskal', '复杂度', '图', '全概率', '贝叶斯', '指数分布', '泊松', '正态',
    '均匀分布', '最大似然', 'mle', '方差', '协方差', '相关系数', '无记忆', '高斯定理',
    '静电场', '电势', '法拉第', '电磁感应', '动生', '楞次', '刚体', '转动惯量', '平行轴',
    '高数', '线代', '数据结构', '概率论', '大物', '物理',
  ];

  const matchedTerms = DOMAIN_TERMS.filter((term) => q.includes(term));
  const rawTokens = question
    .toLowerCase()
    .replace(/[？?！!，,。.、；;：:（）()]/g, ' ')
    .split(/\s+/)
    .filter((t) => t.length >= 2);
  const stopWords = new Set(['哪些', '什么', '怎么', '如何', '常见', '帮我', '一下', '可以', '请问', '易错点', '易错', '常考', '公式', '判定', '最快']);
  const tokens = Array.from(new Set([...matchedTerms, ...rawTokens])).filter((t) => !stopWords.has(t));

  const scoreItem = (hay: string) => {
    let score = 0;
    const low = hay.toLowerCase();
    for (const term of matchedTerms) {
      if (low.includes(term)) score += 3;
    }
    for (const t of tokens) {
      if (low.includes(t)) score += 1;
    }
    return score;
  };

  const matchedFormulas = state.formulas
    .map((f) => ({
      item: f,
      score: scoreItem(`${f.title} ${f.category} ${f.mnemonic ?? ''} ${f.trap ?? ''} ${f.condition ?? ''}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  const matchedCards = state.flashcards
    .map((c) => ({
      item: c,
      score: scoreItem(`${c.chapterTitle} ${c.front} ${c.back} ${c.hint ?? ''}`),
    }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .map((x) => x.item);

  if (matchedFormulas.length > 0 || matchedCards.length > 0) {
    const parts: string[] = [];
    if (matchedFormulas.length > 0) {
      parts.push(
        '**命中公式库：**\n' +
          matchedFormulas
            .slice(0, 3)
            .map(
              (f) =>
                `• **${f.title}**（${f.category}）\n$$${f.latex}$$\n${f.trap ? `⚠ 易错：${f.trap}` : f.mnemonic ? `💡 口诀：${f.mnemonic}` : ''}`,
            )
            .join('\n\n'),
      );
    }
    if (matchedCards.length > 0) {
      parts.push(
        '**命中闪卡：**\n' +
          matchedCards
            .slice(0, 2)
            .map((c) => `• **问：** ${c.front}\n**答：** ${c.back}`)
            .join('\n\n'),
      );
    }
    return {
      source: 'local-index',
      content:
        parts.join('\n\n') +
        '\n\n---\n*（当前为离线检索模式；在「设置」中填入 Gemini API Key 后可进行自由推导与定制出题。）*',
    };
  }

  return {
    source: 'local-index',
    content: `我在本地考纲、公式库与错题本中暂未直接命中 **“${question}”**。\n\n你可以：\n1. 尝试关键词：\`泰勒\`、\`伴随矩阵\`、\`正定\`、\`二叉树\`、\`排序\`、\`指数分布\`、\`高斯定理\`、\`错题\` 或 \`计划\`；\n2. 在「设置」中填入 \`Gemini API Key\`（或启用 Cloudflare Worker 代理 \`/api/tutor\`），即可直接由 **Gemini 4 Hydrogen** 分步推导解答！`,
  };
}

export async function askTutor(question: string, state: AppState): Promise<TutorReply> {
  const systemInstruction = buildSystemContext(state);

  // 1. Prefer Cloudflare Worker proxy if enabled (keeps API key strictly server-side!)
  if (state.settings.useWorkerProxy) {
    try {
      const res = await fetch('/api/tutor', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: question,
          systemInstruction,
          model: state.settings.geminiModel || 'gemini-4-hydrogen',
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { text?: string };
        if (data.text) {
          return { content: data.text, source: 'worker-proxy' };
        }
      }
      throw new Error(`HTTP ${res.status}`);
    } catch (err) {
      const fb = localFallbackReply(question, state);
      return {
        source: 'local-index',
        content: `（Cloudflare Worker \`/api/tutor\` 暂不可用：${err instanceof Error ? err.message : '网络错误'}，已自动切换至离线检索）\n\n${fb.content}`,
      };
    }
  }

  // 2. Direct browser Gemini API call when user explicitly provides their own key locally
  const apiKey = state.settings.geminiApiKey.trim();
  if (apiKey) {
    const model = state.settings.geminiModel || 'gemini-4-hydrogen';
    try {
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'x-goog-api-key': apiKey,
          },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemInstruction }] },
            contents: [{ role: 'user', parts: [{ text: question }] }],
            generationConfig: { temperature: 0.45 },
          }),
        },
      );
      if (!res.ok) {
        const errText = await res.text();
        throw new Error(`Gemini API ${res.status}: ${errText.slice(0, 120)}`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const text =
        data.candidates?.[0]?.content?.parts
          ?.map((p) => p.text ?? '')
          .join('')
          .trim() || '';
      if (!text) throw new Error('空响应');
      return { content: text, source: 'gemini-live' };
    } catch (err) {
      const fb = localFallbackReply(question, state);
      return {
        source: 'local-index',
        content: `（Gemini 直连失败：${err instanceof Error ? err.message : '未知错误'}，已切换回离线检索）\n\n${fb.content}`,
      };
    }
  }

  return localFallbackReply(question, state);
}

/**
 * Offline deterministic note-to-flashcard / note-to-quiz parser so users can paste
 * Q/A lines or Markdown bullets even WITHOUT an API key.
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
