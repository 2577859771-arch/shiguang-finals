import { useEffect, useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  RotateCw,
  Plus,
  Sparkles,
  CheckCircle2,
  X,
  Trash2,
  Keyboard,
  HelpCircle,
} from 'lucide-react';
import { Course, Flashcard } from '../types';
import { COURSE_PALETTE } from '../lib/colors';
import { computeSm2, isCardDue, ReviewRating } from '../lib/sm2';
import { MathText } from '../components/MathText';
import { parseNotesToFlashcards } from '../lib/aiTutor';

interface FlashcardsPageProps {
  courses: Course[];
  flashcards: Flashcard[];
  onRateCard: (cardId: string, rating: ReviewRating) => void;
  onAddCards: (cards: Flashcard[]) => void;
  onDeleteCard: (cardId: string) => void;
}

export function FlashcardsPage({
  courses,
  flashcards,
  onRateCard,
  onAddCards,
  onDeleteCard,
}: FlashcardsPageProps) {
  const [courseFilter, setCourseFilter] = useState<string>('all');
  const [queueMode, setQueueMode] = useState<'due' | 'all'>('due');
  const [flipped, setFlipped] = useState(false);
  const [showHint, setShowHint] = useState(false);
  const [cursorIndex, setCursorIndex] = useState(0);
  const [reviewedInSession, setReviewedInSession] = useState(0);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [createTab, setCreateTab] = useState<'single' | 'batch'>('single');
  const [formCourse, setFormCourse] = useState(courses[0]?.id ?? 'calc');
  const [formChapter, setFormChapter] = useState('');
  const [formFront, setFormFront] = useState('');
  const [formBack, setFormBack] = useState('');
  const [formHint, setFormHint] = useState('');
  const [formDiff, setFormDiff] = useState<'core' | 'trap' | 'bonus'>('core');
  const [batchRaw, setBatchRaw] = useState('');
  const [batchMessage, setBatchMessage] = useState('');

  const filtered = useMemo(() => {
    return flashcards.filter((c) => {
      if (courseFilter !== 'all' && c.courseId !== courseFilter) return false;
      if (queueMode === 'due' && !isCardDue(c)) return false;
      return true;
    });
  }, [flashcards, courseFilter, queueMode]);

  const currentCard = filtered[cursorIndex % Math.max(1, filtered.length)] ?? null;
  const activeCourse = currentCard ? courses.find((c) => c.id === currentCard.courseId) : null;
  const activePal = activeCourse ? COURSE_PALETTE[activeCourse.color] : COURSE_PALETTE.pine;

  const previews = useMemo(() => {
    if (!currentCard) return [];
    return ([1, 2, 3, 4] as ReviewRating[]).map((r) => computeSm2(currentCard, r));
  }, [currentCard]);

  const handleRate = (rating: ReviewRating) => {
    if (!currentCard) return;
    onRateCard(currentCard.id, rating);
    setReviewedInSession((n) => n + 1);
    setFlipped(false);
    setShowHint(false);
    if (queueMode === 'all') {
      setCursorIndex((i) => (i + 1) % Math.max(1, filtered.length));
    } else {
      setCursorIndex(0);
    }
  };

  // Keyboard shortcuts: Space to flip, 1-4 to grade
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (showCreateModal) return;
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (!currentCard) return;
      if (e.code === 'Space') {
        e.preventDefault();
        setFlipped((f) => !f);
      } else if (flipped && ['1', '2', '3', '4'].includes(e.key)) {
        e.preventDefault();
        handleRate(Number(e.key) as ReviewRating);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const dueCount = flashcards.filter((c) =>
    (courseFilter === 'all' || c.courseId === courseFilter) && isCardDue(c),
  ).length;

  const handleCreateSingle = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formFront.trim() || !formBack.trim()) return;
    onAddCards([
      {
        id: `fc-${Date.now()}`,
        courseId: formCourse,
        chapterTitle: formChapter.trim() || '自定义考点',
        front: formFront.trim(),
        back: formBack.trim(),
        hint: formHint.trim() || undefined,
        difficulty: formDiff,
        repetitions: 0,
        intervalDays: 0,
        easeFactor: 2.5,
        dueAt: Date.now(),
      },
    ]);
    setFormFront('');
    setFormBack('');
    setFormHint('');
    setShowCreateModal(false);
  };

  const handleBatchImport = () => {
    const parsed = parseNotesToFlashcards(batchRaw, formCourse, formChapter.trim() || '笔记批量导入');
    if (parsed.length === 0) {
      setBatchMessage('未识别出问答对，请使用「问题：答案」每行一条格式。');
      return;
    }
    onAddCards(parsed);
    setBatchRaw('');
    setBatchMessage('');
    setShowCreateModal(false);
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
            智能闪卡 · SM-2 记忆舱
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            基于艾宾浩斯遗忘曲线与 SM-2 算法调度复习间隔 · 支持 KaTeX 公式与键盘快捷键。
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreateModal(true)}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium hover:opacity-92 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          新建 / 批量导入
        </button>
      </div>

      {/* Filters & Queue Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          <button
            type="button"
            onClick={() => {
              setCourseFilter('all');
              setCursorIndex(0);
              setFlipped(false);
            }}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
              courseFilter === 'all'
                ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)] hover:text-[var(--ink)]'
            }`}
          >
            全部学科 ({flashcards.length})
          </button>
          {courses.map((c) => {
            const count = flashcards.filter((f) => f.courseId === c.id).length;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  setCourseFilter(c.id);
                  setCursorIndex(0);
                  setFlipped(false);
                }}
                className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-colors cursor-pointer ${
                  courseFilter === c.id
                    ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                    : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)] hover:text-[var(--ink)]'
                }`}
              >
                {c.shortName} ({count})
              </button>
            );
          })}
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
          <button
            type="button"
            onClick={() => {
              setQueueMode('due');
              setCursorIndex(0);
              setFlipped(false);
            }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              queueMode === 'due' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
            }`}
          >
            今日到期 ({dueCount})
          </button>
          <button
            type="button"
            onClick={() => {
              setQueueMode('all');
              setCursorIndex(0);
              setFlipped(false);
            }}
            className={`px-3 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
              queueMode === 'all' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
            }`}
          >
            自由浏览
          </button>
        </div>
      </div>

      {/* Main Flashcard Stage */}
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between text-xs text-[var(--ink-muted)] px-1">
          <span className="tabular-nums">
            本轮已完成 <strong className="text-[var(--pine)]">{reviewedInSession}</strong> 张 · 队列剩余{' '}
            <strong className="text-[var(--ink)]">{filtered.length}</strong> 张
          </span>
          <span className="hidden sm:inline-flex items-center gap-1.5 text-[var(--ink-subtle)]">
            <Keyboard className="w-3.5 h-3.5" />
            空格翻面 · 1~4 评分
          </span>
        </div>

        {!currentCard ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="editorial-card rounded-3xl p-10 sm:p-14 text-center space-y-4"
          >
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--pine-soft)] text-[var(--pine)] flex items-center justify-center">
              <CheckCircle2 className="w-7 h-7" />
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[var(--ink)]">
              今日到期闪卡已全部清零！
            </h2>
            <p className="text-sm text-[var(--ink-muted)] max-w-md mx-auto leading-relaxed">
              大脑会在接下来的睡眠中巩固这批记忆。你可以切换到「自由浏览」再过一遍，或去新建几张易错题卡片。
            </p>
            <div className="flex justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setQueueMode('all')}
                className="px-4 py-2 rounded-xl border border-[var(--border-strong)] text-sm font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
              >
                自由浏览全部
              </button>
              <button
                type="button"
                onClick={() => setShowCreateModal(true)}
                className="px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
              >
                新建闪卡
              </button>
            </div>
          </motion.div>
        ) : (
          <>
            <div className="perspective-1200">
              <motion.div
                key={currentCard.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.22 }}
              >
                <motion.div
                  onClick={() => setFlipped((f) => !f)}
                  animate={{ rotateY: flipped ? 180 : 0 }}
                  transition={{ duration: 0.42, type: 'spring', stiffness: 170, damping: 21 }}
                  className="relative min-h-[340px] sm:min-h-[370px] w-full preserve-3d cursor-pointer"
                >
                  {/* FRONT */}
                  <div className="absolute inset-0 backface-hidden editorial-card rounded-3xl p-6 sm:p-9 flex flex-col justify-between">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {activeCourse && (
                          <span className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${activePal.softBg} ${activePal.text} ${activePal.border}`}>
                            {activeCourse.shortName}
                          </span>
                        )}
                        <span className="text-xs text-[var(--ink-muted)]">{currentCard.chapterTitle}</span>
                        {currentCard.difficulty === 'trap' && (
                          <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--amber-soft)] text-[var(--amber)] font-medium">
                            高频易错
                          </span>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onDeleteCard(currentCard.id);
                        }}
                        className="p-1.5 rounded-lg text-[var(--ink-subtle)] hover:text-[#B4423B] hover:bg-[var(--bg-soft)] cursor-pointer"
                        aria-label="删除闪卡"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="my-6 text-center text-lg sm:text-xl text-[var(--ink)] leading-relaxed">
                      <MathText text={currentCard.front} />
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
                      {currentCard.hint ? (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setShowHint((h) => !h);
                          }}
                          className="inline-flex items-center gap-1.5 text-xs text-[var(--brass)] hover:underline cursor-pointer"
                        >
                          <HelpCircle className="w-3.5 h-3.5" />
                          {showHint ? currentCard.hint : '查看提示'}
                        </button>
                      ) : (
                        <span className="text-xs text-[var(--ink-subtle)]">
                          EF {currentCard.easeFactor.toFixed(2)} · 连续答对 {currentCard.repetitions} 次
                        </span>
                      )}
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pine)]">
                        <RotateCw className="w-3.5 h-3.5" />
                        点击翻看答案
                      </span>
                    </div>
                  </div>

                  {/* BACK */}
                  <div className="absolute inset-0 backface-hidden rotate-y-180 editorial-card rounded-3xl p-6 sm:p-9 flex flex-col justify-between bg-[var(--surface-elevated)] overflow-y-auto">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--pine)] bg-[var(--pine-soft)] px-2.5 py-0.5 rounded-full">
                        <Sparkles className="w-3 h-3" />
                        参考解析
                      </span>
                      <span className="text-xs text-[var(--ink-subtle)]">再次点击可翻回正面</span>
                    </div>

                    <div className="my-5 text-[15px] sm:text-base text-[var(--ink)] leading-relaxed">
                      <MathText text={currentCard.back} />
                    </div>

                    <div className="pt-3 border-t border-[var(--border)] text-center text-xs text-[var(--ink-subtle)]">
                      请诚实评估刚才的回忆程度，SM-2 算法将自动安排下次复习时间
                    </div>
                  </div>
                </motion.div>
              </motion.div>
            </div>

            {/* Grading bar */}
            <AnimatePresence mode="wait">
              {!flipped ? (
                <motion.div
                  key="flip-btn"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="flex justify-center pt-1"
                >
                  <button
                    type="button"
                    onClick={() => setFlipped(true)}
                    className="w-full sm:w-auto px-10 py-3 rounded-2xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium shadow-sm hover:opacity-92 cursor-pointer"
                  >
                    显示答案（Space）
                  </button>
                </motion.div>
              ) : (
                <motion.div
                  key="grade-btns"
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1"
                >
                  {previews.map((p) => {
                    const colorCls =
                      p.rating === 1
                        ? 'border-[#E6C0BC] bg-[#FAEAE8] text-[#A2362F] dark:bg-[#3A211F] dark:border-[#5D332F] dark:text-[#EE9B95]'
                        : p.rating === 2
                          ? 'border-[#E6CABB] bg-[#F8ECE4] text-[#A55225] dark:bg-[#36251B] dark:border-[#513728] dark:text-[#EAA576]'
                          : p.rating === 3
                            ? 'border-[#C5D9CE] bg-[#E7F0EB] text-[#1E4D40] dark:bg-[#1F332C] dark:border-[#2E4D41] dark:text-[#86CBB4]'
                            : 'border-[#C2D2E0] bg-[#E7EEF4] text-[#314A60] dark:bg-[#1F2C36] dark:border-[#2E4152] dark:text-[#98BCD9]';
                    return (
                      <button
                        key={p.rating}
                        type="button"
                        onClick={() => handleRate(p.rating)}
                        className={`p-3 rounded-2xl border text-center transition-transform hover:-translate-y-0.5 cursor-pointer ${colorCls}`}
                      >
                        <div className="text-sm font-semibold">
                          <span className="font-mono text-[11px] opacity-70 mr-1">[{p.rating}]</span>
                          {p.label}
                        </div>
                        <div className="text-[11px] opacity-85 mt-0.5 tabular-nums">{p.sublabel}</div>
                      </button>
                    );
                  })}
                </motion.div>
              )}
            </AnimatePresence>
          </>
        )}
      </div>

      {/* Create / Batch Modal */}
      <AnimatePresence>
        {showCreateModal && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowCreateModal(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-xl rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">新建 / 导入闪卡</h2>
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="p-1.5 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
                <button
                  type="button"
                  onClick={() => setCreateTab('single')}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                    createTab === 'single' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  单张精编（支持 KaTeX）
                </button>
                <button
                  type="button"
                  onClick={() => setCreateTab('batch')}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                    createTab === 'batch' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  文本笔记批量转换
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">所属课程</span>
                  <select
                    value={formCourse}
                    onChange={(e) => setFormCourse(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  >
                    {courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">章节标签</span>
                  <input
                    type="text"
                    placeholder="如：第三章 积分"
                    value={formChapter}
                    onChange={(e) => setFormChapter(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
              </div>

              {createTab === 'single' ? (
                <form onSubmit={handleCreateSingle} className="space-y-3">
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">正面问题（支持 <code className="font-mono">$公式$</code>）*</span>
                    <textarea
                      required
                      rows={2}
                      placeholder="例：写出牛顿-莱布尼茨公式的条件与表达式。"
                      value={formFront}
                      onChange={(e) => setFormFront(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-xs text-[var(--ink-muted)]">背面答案（支持 <code className="font-mono">$$独立公式$$</code>）*</span>
                    <textarea
                      required
                      rows={3}
                      placeholder="例：若 $f(x)$ 连续且 $F'(x)=f(x)$，则 $\int_a^b f(x)dx = F(b)-F(a)$"
                      value={formBack}
                      onChange={(e) => setFormBack(e.target.value)}
                      className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                    />
                  </label>
                  {(formFront || formBack) && (
                    <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 text-xs space-y-1.5">
                      <div className="text-[11px] text-[var(--ink-subtle)]">实时公式预览</div>
                      {formFront && <div><strong>问：</strong><MathText text={formFront} /></div>}
                      {formBack && <div><strong>答：</strong><MathText text={formBack} /></div>}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <label className="block">
                      <span className="text-xs text-[var(--ink-muted)]">提示词（可选）</span>
                      <input
                        type="text"
                        placeholder="记忆口诀或切入点"
                        value={formHint}
                        onChange={(e) => setFormHint(e.target.value)}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                      />
                    </label>
                    <label className="block">
                      <span className="text-xs text-[var(--ink-muted)]">标签</span>
                      <select
                        value={formDiff}
                        onChange={(e) => setFormDiff(e.target.value as 'core' | 'trap' | 'bonus')}
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                      >
                        <option value="core">核心考点</option>
                        <option value="trap">高频易错</option>
                        <option value="bonus">拔高加分</option>
                      </select>
                    </label>
                  </div>
                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--ink-muted)] cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                    >
                      加入闪卡库
                    </button>
                  </div>
                </form>
              ) : (
                <div className="space-y-3">
                  <p className="text-xs text-[var(--ink-muted)] leading-relaxed">
                    每行粘贴一条「问题：答案」（中英文冒号或 <code className="font-mono">-&gt;</code> 均可），无需 API Key 也能批量生成 SM-2 闪卡。
                  </p>
                  <textarea
                    rows={6}
                    placeholder={`等价无穷小适用条件：乘除因子整体替换，加减项谨慎\n矩阵可逆的充要条件：|A| ≠ 0 或 r(A) = n\nDijkstra 限制：不能包含负权边`}
                    value={batchRaw}
                    onChange={(e) => setBatchRaw(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] font-mono text-xs leading-relaxed"
                  />
                  {batchMessage && <p className="text-xs text-[var(--amber)]">{batchMessage}</p>}
                  <div className="flex justify-end gap-2">
                    <button
                      type="button"
                      onClick={() => setShowCreateModal(false)}
                      className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--ink-muted)] cursor-pointer"
                    >
                      取消
                    </button>
                    <button
                      type="button"
                      onClick={handleBatchImport}
                      className="px-5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                    >
                      解析并导入
                    </button>
                  </div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
