import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  CheckCircle2,
  XCircle,
  RotateCcw,
  Plus,
  BookmarkCheck,
  AlertTriangle,
  Play,
  Trash2,
  X,
} from 'lucide-react';
import { Course, MistakeCause, MistakeRecord, QuizQuestion } from '../types';
import { COURSE_PALETTE } from '../lib/colors';
import { MathText } from '../components/MathText';

interface QuizPageProps {
  courses: Course[];
  questions: QuizQuestion[];
  mistakes: MistakeRecord[];
  onAddMistake: (m: Omit<MistakeRecord, 'id' | 'createdAt' | 'resolved' | 'reviewCount'>) => void;
  onToggleMistakeResolved: (id: string) => void;
  onUpdateMistakeReflection: (id: string, reflection: string) => void;
  onDeleteMistake: (id: string) => void;
}

const CAUSES: MistakeCause[] = ['概念混淆', '计算失误', '审题不清', '公式记错', '思路卡壳'];

export function QuizPage({
  courses,
  questions,
  mistakes,
  onAddMistake,
  onToggleMistakeResolved,
  onUpdateMistakeReflection,
  onDeleteMistake,
}: QuizPageProps) {
  const [subTab, setSubTab] = useState<'quiz' | 'mistakes'>('quiz');
  const [courseFilter, setCourseFilter] = useState<string>('all');

  // Quiz run state
  const [sessionActive, setSessionActive] = useState(false);
  const [sessionIds, setSessionIds] = useState<string[]>([]);
  const [qIndex, setQIndex] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const [correctCount, setCorrectCount] = useState(0);
  const [wrongCount, setWrongCount] = useState(0);
  const [finished, setFinished] = useState(false);
  const [shortInput, setShortInput] = useState('');

  // Mistake filters & manual add
  const [mistakeFilter, setMistakeFilter] = useState<'open' | 'all' | 'resolved'>('open');
  const [showAddMistake, setShowAddMistake] = useState(false);
  const [mCourse, setMCourse] = useState(courses[0]?.id ?? 'calc');
  const [mPrompt, setMPrompt] = useState('');
  const [mMine, setMMine] = useState('');
  const [mCorrect, setMCorrect] = useState('');
  const [mExplain, setMExplain] = useState('');
  const [mCause, setMCause] = useState<MistakeCause>('概念混淆');

  const pool = useMemo(
    () => questions.filter((q) => courseFilter === 'all' || q.courseId === courseFilter),
    [questions, courseFilter],
  );

  const sessionQuestions = useMemo(
    () => sessionIds.map((id) => questions.find((q) => q.id === id)).filter(Boolean) as QuizQuestion[],
    [sessionIds, questions],
  );

  const currentQ = sessionQuestions[qIndex] ?? null;

  const startQuiz = () => {
    const shuffled = [...pool].sort(() => Math.random() - 0.5).slice(0, Math.min(8, pool.length));
    setSessionIds(shuffled.map((q) => q.id));
    setQIndex(0);
    setSelectedChoice(null);
    setShortInput('');
    setRevealed(false);
    setCorrectCount(0);
    setWrongCount(0);
    setFinished(false);
    setSessionActive(true);
  };

  const handleChoose = (idx: number) => {
    if (!currentQ || revealed) return;
    setSelectedChoice(idx);
    setRevealed(true);
    const isCorrect = idx === currentQ.answerIndex;
    if (isCorrect) {
      setCorrectCount((n) => n + 1);
    } else {
      setWrongCount((n) => n + 1);
      // Automatically record to Error Notebook!
      onAddMistake({
        courseId: currentQ.courseId,
        questionId: currentQ.id,
        prompt: currentQ.prompt,
        myAnswer: currentQ.options?.[idx] ?? String(idx),
        correctAnswer: currentQ.answerText,
        explanation: currentQ.explanation,
        cause: '概念混淆',
        reflection: '',
      });
    }
  };

  const handleShortGrade = (ok: boolean) => {
    if (!currentQ) return;
    if (ok) {
      setCorrectCount((n) => n + 1);
    } else {
      setWrongCount((n) => n + 1);
      onAddMistake({
        courseId: currentQ.courseId,
        questionId: currentQ.id,
        prompt: currentQ.prompt,
        myAnswer: shortInput.trim() || '未完整答出',
        correctAnswer: currentQ.answerText,
        explanation: currentQ.explanation,
        cause: '思路卡壳',
        reflection: '',
      });
    }
    goNext();
  };

  const goNext = () => {
    if (qIndex + 1 >= sessionQuestions.length) {
      setFinished(true);
    } else {
      setQIndex((i) => i + 1);
      setSelectedChoice(null);
      setShortInput('');
      setRevealed(false);
    }
  };

  const filteredMistakes = useMemo(() => {
    return mistakes.filter((m) => {
      if (courseFilter !== 'all' && m.courseId !== courseFilter) return false;
      if (mistakeFilter === 'open') return !m.resolved;
      if (mistakeFilter === 'resolved') return m.resolved;
      return true;
    });
  }, [mistakes, courseFilter, mistakeFilter]);

  const handleCreateMistake = (e: React.FormEvent) => {
    e.preventDefault();
    if (!mPrompt.trim() || !mCorrect.trim()) return;
    onAddMistake({
      courseId: mCourse,
      prompt: mPrompt.trim(),
      myAnswer: mMine.trim() || '（未记录）',
      correctAnswer: mCorrect.trim(),
      explanation: mExplain.trim() || '对照考纲复盘核心公式与推导步骤。',
      cause: mCause,
      reflection: '',
    });
    setMPrompt('');
    setMMine('');
    setMCorrect('');
    setMExplain('');
    setShowAddMistake(false);
  };

  const openMistakesCount = mistakes.filter((m) => !m.resolved).length;

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
            全真自测与智能错题本
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            自测答错会自动沉淀进错题本，按错因分类复盘，直至全部标记「已攻克」。
          </p>
        </div>

        <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
          <button
            type="button"
            onClick={() => setSubTab('quiz')}
            className={`px-3.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
              subTab === 'quiz' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
            }`}
          >
            随机模考自测
          </button>
          <button
            type="button"
            onClick={() => setSubTab('mistakes')}
            className={`px-3.5 py-2 rounded-lg font-medium transition-colors cursor-pointer ${
              subTab === 'mistakes' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
            }`}
          >
            错题本 ({openMistakesCount})
          </button>
        </div>
      </div>

      {/* Course Filter */}
      <div className="flex flex-wrap gap-1.5">
        <button
          type="button"
          onClick={() => setCourseFilter('all')}
          className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
            courseFilter === 'all'
              ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
              : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
          }`}
        >
          全部学科
        </button>
        {courses.map((c) => (
          <button
            key={c.id}
            type="button"
            onClick={() => setCourseFilter(c.id)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border cursor-pointer ${
              courseFilter === c.id
                ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                : 'border-[var(--border)] text-[var(--ink-muted)] bg-[var(--surface)]'
            }`}
          >
            {c.shortName}
          </button>
        ))}
      </div>

      {subTab === 'quiz' ? (
        !sessionActive ? (
          <div className="editorial-card rounded-3xl p-8 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
            <div className="w-14 h-14 mx-auto rounded-2xl bg-[var(--pine-soft)] text-[var(--pine)] flex items-center justify-center">
              <Play className="w-6 h-6" />
            </div>
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[var(--ink)]">
                准备好开始一轮全真自测了吗？
              </h2>
              <p className="text-sm text-[var(--ink-muted)] mt-2 leading-relaxed">
                当前筛选题库共 <strong className="text-[var(--ink)] tabular-nums">{pool.length}</strong> 道精选高频真题（含选择题与简答题），
                每次抽取最多 8 题并附完整 KaTeX 解析；答错题目将自动归入错题本。
              </p>
            </div>
            <button
              type="button"
              disabled={pool.length === 0}
              onClick={startQuiz}
              className="inline-flex items-center gap-2 px-7 py-3 rounded-2xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium shadow-sm hover:opacity-92 disabled:opacity-40 cursor-pointer"
            >
              <Play className="w-4 h-4" />
              立即开始组卷
            </button>
          </div>
        ) : finished ? (
          <motion.div
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            className="editorial-card rounded-3xl p-8 sm:p-10 max-w-xl mx-auto text-center space-y-5"
          >
            <div className="font-serif text-5xl font-semibold text-[var(--pine)] tabular-nums">
              {Math.round((correctCount / Math.max(1, sessionQuestions.length)) * 100)}%
            </div>
            <h2 className="font-serif text-2xl font-semibold text-[var(--ink)]">本轮自测完成</h2>
            <p className="text-sm text-[var(--ink-muted)]">
              答对 <strong className="text-[var(--pine)] tabular-nums">{correctCount}</strong> 题 · 答错{' '}
              <strong className="text-[var(--amber)] tabular-nums">{wrongCount}</strong> 题
              {wrongCount > 0 ? '（错题已自动收录至错题本）' : '，满分通关太稳了！'}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={startQuiz}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
              >
                <RotateCcw className="w-4 h-4" />
                再来一组
              </button>
              <button
                type="button"
                onClick={() => {
                  setSessionActive(false);
                  setSubTab('mistakes');
                }}
                className="px-5 py-2.5 rounded-xl border border-[var(--border-strong)] text-sm font-medium text-[var(--ink)] cursor-pointer"
              >
                查看错题本 ({openMistakesCount})
              </button>
            </div>
          </motion.div>
        ) : (
          currentQ && (
            <motion.div
              key={currentQ.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              className="editorial-card rounded-3xl p-6 sm:p-8 max-w-3xl mx-auto space-y-6"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono px-2.5 py-1 rounded-lg bg-[var(--bg-soft)] text-[var(--ink)] tabular-nums">
                    第 {qIndex + 1} / {sessionQuestions.length} 题
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">
                    {courses.find((c) => c.id === currentQ.courseId)?.shortName} · {currentQ.chapterTitle}
                  </span>
                  <span className="text-[11px] px-2 py-0.5 rounded-full bg-[var(--brass-soft)] text-[var(--brass)] font-medium">
                    {currentQ.difficulty}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setSessionActive(false)}
                  className="text-xs text-[var(--ink-subtle)] hover:text-[var(--ink)] cursor-pointer"
                >
                  退出模考
                </button>
              </div>

              <div className="text-base sm:text-lg text-[var(--ink)] leading-relaxed">
                <MathText text={currentQ.prompt} />
              </div>

              {currentQ.type === 'choice' && currentQ.options ? (
                <div className="grid grid-cols-1 gap-2.5">
                  {currentQ.options.map((opt, idx) => {
                    const isPicked = selectedChoice === idx;
                    const isAns = idx === currentQ.answerIndex;
                    let cls =
                      'border-[var(--border)] bg-[var(--bg)]/60 hover:border-[var(--border-strong)] text-[var(--ink)]';
                    if (revealed) {
                      if (isAns) {
                        cls =
                          'border-[#1E4D40] bg-[#E7F0EB] text-[#1E4D40] dark:border-[#67B49B] dark:bg-[#1F332C] dark:text-[#86CBB4]';
                      } else if (isPicked && !isAns) {
                        cls =
                          'border-[#B4423B] bg-[#FAEAE8] text-[#A2362F] dark:border-[#E08A84] dark:bg-[#3A211F] dark:text-[#EE9B95]';
                      } else {
                        cls = 'border-[var(--border)] opacity-55 text-[var(--ink-muted)]';
                      }
                    }
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={revealed}
                        onClick={() => handleChoose(idx)}
                        className={`flex items-center gap-3 p-4 rounded-2xl border text-left transition-all cursor-pointer disabled:cursor-default ${cls}`}
                      >
                        <span className="w-7 h-7 rounded-lg bg-[var(--surface)] border border-current/20 flex items-center justify-center text-xs font-mono font-semibold shrink-0">
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <span className="flex-1 text-sm sm:text-[15px]">
                          <MathText text={opt} />
                        </span>
                        {revealed && isAns && <CheckCircle2 className="w-5 h-5 shrink-0" />}
                        {revealed && isPicked && !isAns && <XCircle className="w-5 h-5 shrink-0" />}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <div className="space-y-3">
                  <textarea
                    rows={3}
                    value={shortInput}
                    onChange={(e) => setShortInput(e.target.value)}
                    placeholder="先在脑海或输入框写出你的要点，再点击下方核对标准答案..."
                    className="w-full px-3.5 py-2.5 rounded-2xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                  {!revealed && (
                    <button
                      type="button"
                      onClick={() => setRevealed(true)}
                      className="px-5 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                    >
                      核对参考答案
                    </button>
                  )}
                </div>
              )}

              {revealed && (
                <motion.div
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="p-4 sm:p-5 rounded-2xl bg-[var(--bg)] border border-[var(--border)] space-y-2"
                >
                  <div className="text-xs font-semibold text-[var(--pine)]">
                    正确答案：<MathText text={currentQ.answerText} />
                  </div>
                  <div className="text-sm text-[var(--ink)] leading-relaxed">
                    <MathText text={currentQ.explanation} />
                  </div>
                  <div className="pt-3 flex flex-wrap justify-end gap-2">
                    {currentQ.type === 'short' ? (
                      <>
                        <button
                          type="button"
                          onClick={() => handleShortGrade(false)}
                          className="px-4 py-2 rounded-xl border border-[#E6C0BC] bg-[#FAEAE8] text-[#A2362F] text-xs font-medium cursor-pointer"
                        >
                          没答全，记入错题本
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShortGrade(true)}
                          className="px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
                        >
                          已答出要点，下一题
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={goNext}
                        className="px-5 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                      >
                        {qIndex + 1 >= sessionQuestions.length ? '查看结算成绩' : '下一题'}
                      </button>
                    )}
                  </div>
                </motion.div>
              )}
            </motion.div>
          )
        )
      ) : (
        /* Error Notebook */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
              {[
                { id: 'open', label: `待攻克 (${mistakes.filter((m) => !m.resolved).length})` },
                { id: 'resolved', label: `已攻克 (${mistakes.filter((m) => m.resolved).length})` },
                { id: 'all', label: `全部 (${mistakes.length})` },
              ].map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setMistakeFilter(tab.id as 'open' | 'all' | 'resolved')}
                  className={`px-3 py-1.5 rounded-lg font-medium cursor-pointer ${
                    mistakeFilter === tab.id ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setShowAddMistake(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              手动录入错题
            </button>
          </div>

          {filteredMistakes.length === 0 ? (
            <div className="editorial-card rounded-2xl p-10 text-center text-sm text-[var(--ink-muted)]">
              当前筛选下没有错题记录，保持好状态！
            </div>
          ) : (
            <div className="space-y-3">
              {filteredMistakes.map((m) => {
                const course = courses.find((c) => c.id === m.courseId);
                const pal = course ? COURSE_PALETTE[course.color] : COURSE_PALETTE.amber;
                return (
                  <div
                    key={m.id}
                    className={`editorial-card rounded-2xl p-5 space-y-3 ${m.resolved ? 'opacity-70' : ''}`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {course && (
                          <span className={`text-[11px] px-2 py-0.5 rounded-full font-medium border ${pal.softBg} ${pal.text} ${pal.border}`}>
                            {course.shortName}
                          </span>
                        )}
                        <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[var(--amber-soft)] text-[var(--amber)] font-medium">
                          <AlertTriangle className="w-3 h-3" />
                          {m.cause}
                        </span>
                        {m.resolved && (
                          <span className="inline-flex items-center gap-1 text-[11px] px-2 py-0.5 rounded-full bg-[var(--pine-soft)] text-[var(--pine)] font-medium">
                            <BookmarkCheck className="w-3 h-3" />
                            已攻克
                          </span>
                        )}
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => onToggleMistakeResolved(m.id)}
                          className="px-3 py-1 rounded-lg border border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
                        >
                          {m.resolved ? '标为待重练' : '标为已攻克'}
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMistake(m.id)}
                          className="p-1.5 rounded-lg text-[var(--ink-subtle)] hover:text-[#B4423B] cursor-pointer"
                          aria-label="删除错题"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="text-sm sm:text-[15px] text-[var(--ink)] leading-relaxed">
                      <MathText text={m.prompt} />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                      <div className="p-2.5 rounded-xl bg-[#FAEAE8]/70 dark:bg-[#3A211F]/60 border border-[#E6C0BC]/70 dark:border-[#5D332F]">
                        <span className="text-[#A2362F] dark:text-[#EE9B95] font-medium">当时作答：</span>
                        <MathText text={m.myAnswer} />
                      </div>
                      <div className="p-2.5 rounded-xl bg-[#E7F0EB]/70 dark:bg-[#1F332C]/60 border border-[#C5D9CE]/70 dark:border-[#2E4D41]">
                        <span className="text-[#1E4D40] dark:text-[#86CBB4] font-medium">正确结论：</span>
                        <MathText text={m.correctAnswer} />
                      </div>
                    </div>

                    <div className="text-xs text-[var(--ink-muted)] leading-relaxed">
                      <strong>解析：</strong>
                      <MathText text={m.explanation} />
                    </div>

                    <input
                      type="text"
                      value={m.reflection}
                      onChange={(e) => onUpdateMistakeReflection(m.id, e.target.value)}
                      placeholder="写下你的避坑反思（如：下次先看阶数 n 再提公因数）..."
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
                    />
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Manual Mistake Modal */}
      <AnimatePresence>
        {showAddMistake && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowAddMistake(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateMistake}
              className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-3.5"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">录入期末错题</h2>
                <button
                  type="button"
                  onClick={() => setShowAddMistake(false)}
                  className="p-1.5 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">课程</span>
                  <select
                    value={mCourse}
                    onChange={(e) => setMCourse(e.target.value)}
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
                  <span className="text-xs text-[var(--ink-muted)]">主要错因</span>
                  <select
                    value={mCause}
                    onChange={(e) => setMCause(e.target.value as MistakeCause)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  >
                    {CAUSES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">题目摘要（支持 <code className="font-mono">$公式$</code>）*</span>
                <textarea
                  required
                  rows={2}
                  value={mPrompt}
                  onChange={(e) => setMPrompt(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                />
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">我的错解</span>
                  <input
                    type="text"
                    value={mMine}
                    onChange={(e) => setMMine(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">正确答案 *</span>
                  <input
                    required
                    type="text"
                    value={mCorrect}
                    onChange={(e) => setMCorrect(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
              </div>
              <label className="block">
                <span className="text-xs text-[var(--ink-muted)]">解析要点</span>
                <textarea
                  rows={2}
                  value={mExplain}
                  onChange={(e) => setMExplain(e.target.value)}
                  className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                />
              </label>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddMistake(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--ink-muted)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                >
                  保存到错题本
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
