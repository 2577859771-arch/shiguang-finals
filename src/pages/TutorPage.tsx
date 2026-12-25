import { useRef, useState } from 'react';
import {
  Send,
  Sparkles,
  Copy,
  Check,
  Layers,
  Settings2,
  Bot,
  Loader2,
  ExternalLink,
  Trash2,
} from 'lucide-react';
import { AiProviderId, AppSettings, AppState, Flashcard, TutorMessage } from '../types';
import { AI_PROVIDERS, createDefaultProviderConfigs, getActiveProviderConfig, isStaticOnlyHost } from '../lib/aiProviders';
import { askTutor, buildNotePromptForExternalAI, parseNotesToFlashcards } from '../lib/aiTutor';
import { MathText } from '../components/MathText';

interface TutorPageProps {
  state: AppState;
  onAddMessage: (msg: TutorMessage) => void;
  onClearMessages: () => void;
  onAddFlashcards: (cards: Flashcard[]) => void;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
  onOpenSettings: () => void;
}

const QUICK_PROMPTS = [
  '帮我排今天的复习优先级计划',
  '总结一下我错题本里的薄弱点',
  '泰勒展开常见易错点有哪些？',
  '正定矩阵怎么判定最快？',
  '二叉树与排序算法常考公式',
];

export function TutorPage({
  state,
  onAddMessage,
  onClearMessages,
  onAddFlashcards,
  onUpdateSettings,
  onOpenSettings,
}: TutorPageProps) {
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [noteCourse, setNoteCourse] = useState(state.courses[0]?.id ?? 'calc');
  const [noteText, setNoteText] = useState('');
  const [noteStatus, setNoteStatus] = useState('');
  const [copiedPrompt, setCopiedPrompt] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);

  const { spec: activeSpec, config: activeCfg } = getActiveProviderConfig(state.settings);
  const providerConfigs = state.settings.providerConfigs ?? createDefaultProviderConfigs();
  const isLiveMode = Boolean(
    activeCfg.apiKey.trim() ||
      (state.settings.useWorkerProxy && activeSpec.id === 'gemini' && !isStaticOnlyHost()),
  );

  const handleInlineKeySave = (keyVal: string) => {
    const next = {
      ...providerConfigs,
      [activeSpec.id]: { ...providerConfigs[activeSpec.id], ...activeCfg, apiKey: keyVal },
    };
    onUpdateSettings({
      providerConfigs: next,
      ...(activeSpec.id === 'gemini' ? { geminiApiKey: keyVal } : {}),
    });
  };

  const handleSend = async (promptText?: string) => {
    const text = (promptText ?? input).trim();
    if (!text || loading) return;
    setInput('');
    const userMsg: TutorMessage = {
      id: `tm-u-${Date.now()}`,
      role: 'user',
      content: text,
      createdAt: Date.now(),
    };
    onAddMessage(userMsg);
    setLoading(true);
    try {
      const reply = await askTutor(text, state);
      onAddMessage({
        id: `tm-a-${Date.now() + 1}`,
        role: 'assistant',
        content: reply.content,
        source: reply.source,
        createdAt: Date.now(),
      });
    } finally {
      setLoading(false);
      setTimeout(() => {
        scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: 'smooth' });
      }, 60);
    }
  };

  const handleConvertNotes = () => {
    const parsed = parseNotesToFlashcards(noteText, noteCourse, '笔记速转闪卡');
    if (parsed.length === 0) {
      setNoteStatus('请使用「问题：答案」每行一条的格式，或先复制右侧提示词给 Gemini 生成。');
      return;
    }
    onAddFlashcards(parsed);
    setNoteText('');
    setNoteStatus(`已成功生成并导入 ${parsed.length} 张 SM-2 闪卡！可在「智能闪卡」模块立即背诵。`);
  };

  const handleCopyPrompt = async () => {
    const course = state.courses.find((c) => c.id === noteCourse);
    const tpl = buildNotePromptForExternalAI(course?.name ?? '期末课程', noteText);
    try {
      await navigator.clipboard.writeText(tpl);
      setCopiedPrompt(true);
      setTimeout(() => setCopiedPrompt(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <div className="eyebrow">MULTI-MODEL AI TUTOR</div>
          <h1 className="display-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)] mt-1">
            AI 助教与笔记工坊
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            自由切换 Gemini / DeepSeek / GLM / GPT / Qwen，一键直达对应平台复制 API Key；未填 Key 时离线检索立即可用。
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <select
            value={activeSpec.id}
            onChange={(e) => onUpdateSettings({ activeProvider: e.target.value as AiProviderId })}
            aria-label="切换 AI 平台"
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs font-medium text-[var(--ink)]"
          >
            {AI_PROVIDERS.map((p) => (
              <option key={p.id} value={p.id}>
                {p.shortName} · {state.settings.providerConfigs?.[p.id]?.model || p.defaultModel}
              </option>
            ))}
          </select>
          <a
            href={activeSpec.apiKeyUrl}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium hover:opacity-92"
          >
            获取 {activeSpec.shortName} Key
            <ExternalLink className="w-3.5 h-3.5" />
          </a>
          <button
            type="button"
            onClick={onOpenSettings}
            className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border cursor-pointer ${
              isLiveMode
                ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/35'
                : 'bg-[var(--brass-soft)] text-[var(--brass)] border-[var(--brass)]/35'
            }`}
          >
            <Settings2 className="w-3.5 h-3.5" />
            {isLiveMode ? `已连接 ${activeSpec.shortName}` : '填入 Key / 换模型'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Chat Panel */}
        <div className="lg:col-span-7 editorial-card rounded-3xl flex flex-col h-[560px] overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[var(--border)] flex items-center justify-between gap-2 bg-[var(--surface-elevated)]">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="w-8 h-8 rounded-xl bg-[var(--pine-soft)] text-[var(--pine)] flex items-center justify-center shrink-0">
                <Sparkles className="w-4 h-4" />
              </span>
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[var(--ink)] truncate">
                  拾光 AI 导师 · {isLiveMode ? `${activeSpec.shortName} (${activeCfg.model})` : '待接入 API'}
                </div>
                <div className="text-[11px] text-[var(--ink-subtle)] truncate">
                  {isLiveMode
                    ? '已支持任意学科提问、LaTeX 分步推导与连续多轮追问'
                    : '未填 Key 仅能检索本地笔记；下方可直接粘贴 API Key 解锁全能对话'}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={onClearMessages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-[11px] text-[var(--ink-subtle)] hover:text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer shrink-0"
              title="清空对话记录"
            >
              <Trash2 className="w-3 h-3" />
              清空
            </button>
          </div>

          {!isLiveMode && (
            <div className="px-4 py-2.5 bg-[var(--brass-soft)]/70 border-b border-[var(--brass)]/25 flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-medium text-[var(--brass)] shrink-0">
                粘贴 {activeSpec.shortName} Key 立即解锁任意提问：
              </span>
              <input
                type="password"
                placeholder={activeSpec.keyPlaceholder}
                value={activeCfg.apiKey}
                onChange={(e) => handleInlineKeySave(e.target.value)}
                className="flex-1 min-w-[140px] px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
              />
              <a
                href={activeSpec.apiKeyUrl}
                target="_blank"
                rel="noreferrer"
                className="text-[11px] font-medium text-[var(--pine)] hover:underline inline-flex items-center gap-0.5 shrink-0"
              >
                去复制 Key <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}

          <div ref={scrollRef} className="flex-1 overflow-y-auto p-5 space-y-4">
            {state.tutorMessages.map((msg) => (
              <div
                key={msg.id}
                className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
              >
                <div
                  className={`max-w-[88%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                    msg.role === 'user'
                      ? 'bg-[var(--pine)] text-[var(--pine-fg)] rounded-br-sm'
                      : 'bg-[var(--bg)] border border-[var(--border)] text-[var(--ink)] rounded-bl-sm'
                  }`}
                >
                  {msg.role === 'assistant' && msg.source && (
                    <div className="text-[10px] font-mono text-[var(--ink-subtle)] mb-1.5">
                      {msg.source === 'gemini-live'
                        ? 'GEMINI LIVE'
                        : msg.source === 'worker-proxy'
                          ? 'CLOUDFLARE WORKER /API/TUTOR'
                          : msg.source === 'local-index'
                            ? 'OFFLINE KNOWLEDGE INDEX'
                            : msg.source}
                    </div>
                  )}
                  <MathText text={msg.content} />
                </div>
              </div>
            ))}
            {loading && (
              <div className="flex items-center gap-2 text-xs text-[var(--ink-muted)]">
                <Loader2 className="w-4 h-4 animate-spin text-[var(--pine)]" />
                正在推导解答...
              </div>
            )}
          </div>

          <div className="px-4 py-2.5 border-t border-[var(--border)] bg-[var(--bg)]/50 space-y-2.5">
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleSend(q)}
                  className="text-[11px] px-2.5 py-1 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--ink-muted)] hover:text-[var(--ink)] hover:border-[var(--border-strong)] cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleSend();
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="问一道公式、错题解析或让助教帮你规划复习..."
                className="flex-1 px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-sm text-[var(--ink)]"
              />
              <button
                type="submit"
                disabled={loading}
                className="px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Send className="w-4 h-4" />
                发送
              </button>
            </form>
          </div>
        </div>

        {/* Note to Flashcard + SDK Panel */}
        <div className="lg:col-span-5 space-y-4">
          <div className="editorial-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[var(--pine)]" />
              <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">笔记速转闪卡工坊</h2>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              粘贴课堂重点（格式：<code className="font-mono text-[11px]">考点问题：答案解析</code>），一键批量导入 SM-2 闪卡队列；也可复制专用提示词给 Gemini 提炼。
            </p>
            <select
              value={noteCourse}
              onChange={(e) => setNoteCourse(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  导入到：{c.name}
                </option>
              ))}
            </select>
            <textarea
              rows={5}
              value={noteText}
              onChange={(e) => setNoteText(e.target.value)}
              placeholder={`例：\n拉格朗日中值定理条件：闭区间连续，开区间可导\n实对称矩阵特征向量性质：不同特征值对应的特征向量正交`}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs font-mono leading-relaxed text-[var(--ink)]"
            />
            {noteStatus && (
              <p className="text-xs text-[var(--pine)] bg-[var(--pine-soft)] px-3 py-2 rounded-xl">
                {noteStatus}
              </p>
            )}
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleConvertNotes}
                className="flex-1 px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
              >
                解析导入闪卡库
              </button>
              <button
                type="button"
                onClick={handleCopyPrompt}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                {copiedPrompt ? <Check className="w-3.5 h-3.5 text-[var(--pine)]" /> : <Copy className="w-3.5 h-3.5" />}
                复制出题提示词
              </button>
            </div>
          </div>

          <div className="editorial-card rounded-2xl p-5 space-y-2.5">
            <div className="flex items-center gap-2">
              <Bot className="w-4 h-4 text-[var(--brass)]" />
              <h3 className="font-serif text-base font-semibold text-[var(--ink)]">
                Google Antigravity SDK 本地伴侣
              </h3>
            </div>
            <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
              项目内置 <code className="px-1 py-0.5 rounded bg-[var(--bg-soft)] font-mono">agent/study_coach.py</code>，
              可读取导出的 <code className="px-1 py-0.5 rounded bg-[var(--bg-soft)] font-mono">shiguang-finals-backup-*.json</code>{' '}
              并自动生成多日冲刺提纲与薄弱点复盘报告。
            </p>
            <pre className="p-3 rounded-xl bg-[#181B19] text-[#E9E3D8] text-[11px] font-mono overflow-x-auto leading-relaxed">
{`export GEMINI_API_KEY="your-key"
uv run --with google-antigravity \\
  python3 agent/study_coach.py`}
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
