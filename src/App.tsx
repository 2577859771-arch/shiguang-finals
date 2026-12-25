import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  LayoutDashboard,
  BookOpen,
  Layers,
  FileCheck2,
  Sigma,
  Timer,
  BookMarked,
  Sparkles,
  Settings,
  Sun,
  Moon,
  Search,
  X,
} from 'lucide-react';
import {
  AppSettings,
  AppState,
  ChapterMastery,
  Course,
  Flashcard,
  FormulaItem,
  MistakeRecord,
  NavTab,
  TutorMessage,
  UploadedMaterialMeta,
} from './types';
import { createSeedState } from './data/seed';
import { exportStateJson, loadAppState, saveAppState } from './lib/storage';
import { parseNotesToFlashcards } from './lib/aiTutor';
import { applySm2, isCardDue, ReviewRating } from './lib/sm2';
import { todayISO } from './lib/dates';
import { OverviewPage } from './pages/OverviewPage';
import { CoursesPage } from './pages/CoursesPage';
import { FlashcardsPage } from './pages/FlashcardsPage';
import { QuizPage } from './pages/QuizPage';
import { FormulasPage } from './pages/FormulasPage';
import { PlannerPage } from './pages/PlannerPage';
import { ResourcesPage } from './pages/ResourcesPage';
import { TutorPage } from './pages/TutorPage';
import { SettingsModal } from './components/SettingsModal';

const NAV_ITEMS: { id: NavTab; label: string; short: string; icon: typeof LayoutDashboard }[] = [
  { id: 'overview', label: '总览驾驶舱', short: '总览', icon: LayoutDashboard },
  { id: 'courses', label: '课程与考纲', short: '课程', icon: BookOpen },
  { id: 'flashcards', label: '智能闪卡', short: '闪卡', icon: Layers },
  { id: 'quiz', label: '自测与错题', short: '自测', icon: FileCheck2 },
  { id: 'formulas', label: '公式速查库', short: '公式', icon: Sigma },
  { id: 'planner', label: '计划与番茄钟', short: '专注', icon: Timer },
  { id: 'resources', label: '开源资料馆', short: '资料', icon: BookMarked },
  { id: 'tutor', label: 'AI 助教工坊', short: 'AI', icon: Sparkles },
];

export default function App() {
  const [state, setState] = useState<AppState>(() => loadAppState(createSeedState()));
  const [tab, setTab] = useState<NavTab>('overview');
  const [selectedCourseId, setSelectedCourseId] = useState<string | null>(null);
  const [resourceFocusCourseId, setResourceFocusCourseId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [globalQuery, setGlobalQuery] = useState('');
  const [toast, setToast] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((cur) => (cur === msg ? null : cur)), 2400);
  };

  // Persist to localStorage
  useEffect(() => {
    saveAppState(state);
  }, [state]);

  // Apply dark mode class
  useEffect(() => {
    document.documentElement.classList.toggle('dark', state.settings.theme === 'dark');
  }, [state.settings.theme]);

  // Cmd/Ctrl+K global search shortcut
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((v) => !v);
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const dueCardsCount = useMemo(
    () => state.flashcards.filter((c) => isCardDue(c)).length,
    [state.flashcards],
  );
  const openMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes],
  );

  // Quick global search hits
  const searchResults = useMemo(() => {
    const q = globalQuery.trim().toLowerCase();
    if (!q) return [];
    const hits: { id: string; kind: string; title: string; subtitle: string; onGo: () => void }[] = [];
    state.courses.forEach((c) => {
      if (`${c.name} ${c.shortName} ${c.code} ${c.overviewNote}`.toLowerCase().includes(q)) {
        hits.push({
          id: `c-${c.id}`,
          kind: '课程',
          title: c.name,
          subtitle: `${c.code} · ${c.examDate}`,
          onGo: () => {
            setSelectedCourseId(c.id);
            setTab('courses');
          },
        });
      }
    });
    state.formulas.forEach((f) => {
      if (`${f.title} ${f.category} ${f.mnemonic ?? ''}`.toLowerCase().includes(q)) {
        hits.push({
          id: `f-${f.id}`,
          kind: '公式',
          title: f.title,
          subtitle: f.category,
          onGo: () => setTab('formulas'),
        });
      }
    });
    state.flashcards.forEach((fc) => {
      if (`${fc.front} ${fc.back} ${fc.chapterTitle}`.toLowerCase().includes(q)) {
        hits.push({
          id: `fc-${fc.id}`,
          kind: '闪卡',
          title: fc.front.replace(/[$*]/g, '').slice(0, 42),
          subtitle: fc.chapterTitle,
          onGo: () => setTab('flashcards'),
        });
      }
    });
    return hits.slice(0, 8);
  }, [globalQuery, state.courses, state.formulas, state.flashcards]);

  // Mutations
  const updateSettings = (patch: Partial<AppSettings>) =>
    setState((s) => ({ ...s, settings: { ...s.settings, ...patch } }));

  const handleOpenCourse = (courseId: string) => {
    setSelectedCourseId(courseId);
    setTab('courses');
  };

  const handleToggleTask = (taskId: string) =>
    setState((s) => ({
      ...s,
      tasks: s.tasks.map((t) => (t.id === taskId ? { ...t, done: !t.done } : t)),
    }));

  const handleAddTask = (
    courseId: string,
    title: string,
    minutes: number,
    priority: 'high' | 'medium' | 'low',
    date = todayISO(),
  ) => {
    setState((s) => ({
      ...s,
      tasks: [
        {
          id: `t-${Date.now()}`,
          courseId,
          title,
          date,
          minutes,
          priority,
          done: false,
        },
        ...s.tasks,
      ],
    }));
    showToast('已添加复习任务');
  };

  const handleDeleteTask = (taskId: string) =>
    setState((s) => ({ ...s, tasks: s.tasks.filter((t) => t.id !== taskId) }));

  const handleAddCourse = (course: Omit<Course, 'id' | 'studiedMinutes'>) => {
    const id = `course-${Date.now()}`;
    setState((s) => ({
      ...s,
      courses: [...s.courses, { ...course, id, studiedMinutes: 0 }],
    }));
    setSelectedCourseId(id);
    showToast(`已创建课程「${course.name}」`);
  };

  const handleUpdateCourse = (
    courseId: string,
    patch: Partial<Omit<Course, 'id' | 'chapters'>>,
  ) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) => (c.id === courseId ? { ...c, ...patch } : c)),
    }));
  };

  const handleMoveCourse = (courseId: string, direction: 'up' | 'down') => {
    setState((s) => {
      const idx = s.courses.findIndex((c) => c.id === courseId);
      if (idx === -1) return s;
      const target = direction === 'up' ? idx - 1 : idx + 1;
      if (target < 0 || target >= s.courses.length) return s;
      const copy = [...s.courses];
      const [moved] = copy.splice(idx, 1);
      copy.splice(target, 0, moved);
      return { ...s, courses: copy };
    });
  };

  const handleDeleteChapter = (courseId: string, chapterId: string) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) =>
        c.id !== courseId ? c : { ...c, chapters: c.chapters.filter((ch) => ch.id !== chapterId) },
      ),
    }));
    showToast('已删除章节');
  };

  const handleAddMaterial = (meta: UploadedMaterialMeta) => {
    setState((s) => ({
      ...s,
      uploadedMaterials: [meta, ...(s.uploadedMaterials ?? [])],
    }));
    showToast(`已保存文件「${meta.name}」`);
  };

  const handleUpdateMaterialNote = (id: string, note: string) => {
    setState((s) => ({
      ...s,
      uploadedMaterials: (s.uploadedMaterials ?? []).map((m) =>
        m.id === id ? { ...m, note } : m,
      ),
    }));
  };

  const handleDeleteMaterial = (id: string) => {
    setState((s) => ({
      ...s,
      uploadedMaterials: (s.uploadedMaterials ?? []).filter((m) => m.id !== id),
    }));
    showToast('文件已移除');
  };

  const handleExtractTextToFlashcards = (courseId: string, text: string, title: string) => {
    const cards = parseNotesToFlashcards(text, courseId, title);
    if (cards.length === 0) {
      showToast('未识别出「问题：答案」格式行，可在笔记工坊手动调整');
      return;
    }
    setState((s) => ({ ...s, flashcards: [...cards, ...s.flashcards] }));
    showToast(`已从「${title}」提取导入 ${cards.length} 张闪卡`);
  };

  const handleFindResourcesForCourse = (courseId: string) => {
    setResourceFocusCourseId(courseId);
    setTab('resources');
  };

  const handleToggleSaveResource = (id: string) => {
    setState((s) => {
      const prev = s.savedResourceIds ?? [];
      const next = prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id];
      return { ...s, savedResourceIds: next };
    });
  };

  const handleDeleteCourse = (courseId: string) => {
    setState((s) => ({
      ...s,
      courses: s.courses.filter((c) => c.id !== courseId),
    }));
    setSelectedCourseId(null);
    showToast('课程已删除');
  };

  const handleUpdateChapterMastery = (
    courseId: string,
    chapterId: string,
    mastery: ChapterMastery,
  ) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) =>
        c.id !== courseId
          ? c
          : {
              ...c,
              chapters: c.chapters.map((ch) => (ch.id === chapterId ? { ...ch, mastery } : ch)),
            },
      ),
    }));
  };

  const handleUpdateChapterNote = (courseId: string, chapterId: string, note: string) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) =>
        c.id !== courseId
          ? c
          : {
              ...c,
              chapters: c.chapters.map((ch) => (ch.id === chapterId ? { ...ch, notes: note } : ch)),
            },
      ),
    }));
  };

  const handleAddChapter = (courseId: string, title: string, summary: string, weight: number) => {
    setState((s) => ({
      ...s,
      courses: s.courses.map((c) =>
        c.id !== courseId
          ? c
          : {
              ...c,
              chapters: [
                ...c.chapters,
                {
                  id: `ch-${Date.now()}`,
                  title,
                  summary,
                  weight,
                  estHours: 3,
                  mastery: 'unstarted',
                  keyPoints: [],
                  notes: '',
                },
              ],
            },
      ),
    }));
    showToast('已添加章节');
  };

  const handleRateCard = (cardId: string, rating: ReviewRating) => {
    setState((s) => ({
      ...s,
      flashcards: s.flashcards.map((c) => (c.id === cardId ? applySm2(c, rating) : c)),
    }));
  };

  const handleAddCards = (cards: Flashcard[]) => {
    setState((s) => ({ ...s, flashcards: [...cards, ...s.flashcards] }));
    showToast(`已导入 ${cards.length} 张闪卡`);
  };

  const handleDeleteCard = (cardId: string) => {
    setState((s) => ({ ...s, flashcards: s.flashcards.filter((c) => c.id !== cardId) }));
    showToast('已删除闪卡');
  };

  const handleAddMistake = (
    m: Omit<MistakeRecord, 'id' | 'createdAt' | 'resolved' | 'reviewCount'>,
  ) => {
    setState((s) => {
      if (m.questionId && s.mistakes.some((x) => x.questionId === m.questionId && !x.resolved)) {
        return s;
      }
      return {
        ...s,
        mistakes: [
          {
            ...m,
            id: `m-${Date.now()}`,
            createdAt: Date.now(),
            resolved: false,
            reviewCount: 0,
          },
          ...s.mistakes,
        ],
      };
    });
    showToast('已收录至错题本');
  };

  const handleToggleMistakeResolved = (id: string) =>
    setState((s) => ({
      ...s,
      mistakes: s.mistakes.map((m) =>
        m.id === id ? { ...m, resolved: !m.resolved, reviewCount: m.reviewCount + 1 } : m,
      ),
    }));

  const handleUpdateMistakeReflection = (id: string, reflection: string) =>
    setState((s) => ({
      ...s,
      mistakes: s.mistakes.map((m) => (m.id === id ? { ...m, reflection } : m)),
    }));

  const handleDeleteMistake = (id: string) =>
    setState((s) => ({ ...s, mistakes: s.mistakes.filter((m) => m.id !== id) }));

  const handleTogglePinFormula = (id: string) =>
    setState((s) => ({
      ...s,
      formulas: s.formulas.map((f) => (f.id === id ? { ...f, pinned: !f.pinned } : f)),
    }));

  const handleAddFormula = (f: Omit<FormulaItem, 'id'>) => {
    setState((s) => ({ ...s, formulas: [{ ...f, id: `f-${Date.now()}` }, ...s.formulas] }));
    showToast('已收录公式并钉选至 A4 速记纸');
  };

  const handleCompleteFocus = (courseId: string, minutes: number, modeLabel: string) => {
    setState((s) => ({
      ...s,
      focusSessions: [
        ...s.focusSessions,
        { id: `s-${Date.now()}`, courseId, minutes, modeLabel, completedAt: Date.now() },
      ],
      courses: s.courses.map((c) =>
        c.id === courseId ? { ...c, studiedMinutes: c.studiedMinutes + minutes } : c,
      ),
    }));
    showToast(`专注完成！已计入 ${minutes} 分钟`);
  };

  const handleAddTutorMessage = (msg: TutorMessage) =>
    setState((s) => ({ ...s, tutorMessages: [...s.tutorMessages, msg] }));

  const handleClearTutorMessages = () => {
    setState((s) => ({
      ...s,
      tutorMessages: [
        {
          id: `tm-reset-${Date.now()}`,
          role: 'assistant',
          source: 'local-index',
          createdAt: Date.now(),
          content: '对话已清空，可以开始新的提问或连续追问任意学科问题。',
        },
      ],
    }));
    showToast('已清空对话');
  };

  const handleImportJson = async (file: File) => {
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AppState;
      if (!Array.isArray(parsed.courses)) throw new Error('格式无效');
      setState((prev) => ({
        ...parsed,
        savedResourceIds: Array.isArray(parsed.savedResourceIds)
          ? parsed.savedResourceIds
          : prev.savedResourceIds,
        uploadedMaterials: Array.isArray(parsed.uploadedMaterials)
          ? parsed.uploadedMaterials
          : prev.uploadedMaterials,
        settings: {
          ...prev.settings,
          ...parsed.settings,
          geminiApiKey: prev.settings.geminiApiKey,
          providerConfigs: prev.settings.providerConfigs,
        },
      }));
      showToast('备份已成功导入恢复');
    } catch {
      showToast('备份文件格式错误，请重试');
    }
  };

  const handleReset = () => {
    setState(createSeedState());
    showToast('已恢复初始示例数据');
  };

  return (
    <div className="relative z-10 min-h-screen flex bg-transparent text-[var(--ink)]">
      {/* Desktop Sidebar Rail */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)]/85 backdrop-blur-md sticky top-0 h-screen p-5 justify-between no-print">
        <div className="space-y-6">
          {/* Brand */}
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="flex items-center gap-3 text-left w-full cursor-pointer group"
          >
            <div className="w-10 h-10 rounded-2xl bg-[#1E4D40] flex items-center justify-center shadow-sm shrink-0">
              <svg viewBox="0 0 36 36" className="w-6 h-6" fill="none" aria-hidden="true">
                <path
                  d="M9 26V11c0-1.5 1.2-2.5 2.7-2.5h12.6c1.5 0 2.7 1 2.7 2.5v15"
                  stroke="#F7F4EE"
                  strokeWidth="2.1"
                  strokeLinecap="round"
                />
                <path d="M9 22h18M14 14h8M14 17.8h5.5" stroke="#D6B269" strokeWidth="1.9" strokeLinecap="round" />
                <circle cx="26.5" cy="8.5" r="2.6" fill="#C26B3A" />
              </svg>
            </div>
            <div className="min-w-0">
              <div className="font-serif font-semibold text-[1.08rem] leading-tight text-[var(--ink)] group-hover:text-[var(--pine)] transition-colors">
                拾光研习
              </div>
              <div className="text-[10px] tracking-[0.18em] uppercase text-[var(--ink-subtle)] font-mono mt-0.5">
                SCHOLIA · FINALS
              </div>
            </div>
          </button>

          {/* Search trigger */}
          <button
            type="button"
            onClick={() => setSearchOpen(true)}
            className="w-full flex items-center justify-between gap-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink-subtle)] hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <span className="inline-flex items-center gap-2">
              <Search className="w-3.5 h-3.5" />
              全局搜索考点...
            </span>
            <kbd className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[var(--surface)] border border-[var(--border)]">
              ⌘K
            </kbd>
          </button>

          {/* Navigation */}
          <nav className="space-y-1" aria-label="主导航">
            {NAV_ITEMS.map((item) => {
              const active = tab === item.id;
              const badge =
                item.id === 'flashcards' && dueCardsCount > 0
                  ? dueCardsCount
                  : item.id === 'quiz' && openMistakesCount > 0
                    ? openMistakesCount
                    : null;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setTab(item.id)}
                  className={`w-full flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-xl text-sm transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--pine-soft)] text-[var(--pine)] font-medium'
                      : 'text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] hover:text-[var(--ink)]'
                  }`}
                >
                  <span className="inline-flex items-center gap-2.5">
                    <item.icon className="w-4 h-4 shrink-0" />
                    {item.label}
                  </span>
                  {badge !== null && (
                    <span
                      className={`text-[10px] font-mono font-semibold px-1.5 py-0.5 rounded-full tabular-nums ${
                        item.id === 'flashcards'
                          ? 'bg-[var(--pine)] text-[var(--pine-fg)]'
                          : 'bg-[var(--amber-soft)] text-[var(--amber)]'
                      }`}
                    >
                      {badge}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Footer actions */}
        <div className="space-y-2.5 pt-4 border-t border-[var(--border)]">
          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="w-full p-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-left hover:border-[var(--border-strong)] transition-colors cursor-pointer"
          >
            <div className="text-xs font-semibold text-[var(--ink)] truncate">
              {state.settings.studentName} · {state.settings.grade}
            </div>
            <div className="text-[10.5px] text-[var(--ink-subtle)] truncate mt-0.5">
              {state.settings.school} · {state.settings.major}
            </div>
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: state.settings.theme === 'light' ? 'dark' : 'light' })
              }
              className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
            >
              {state.settings.theme === 'light' ? (
                <>
                  <Moon className="w-3.5 h-3.5" /> 深夜模式
                </>
              ) : (
                <>
                  <Sun className="w-3.5 h-3.5" /> 晨光模式
                </>
              )}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
              title="设置与生态连接"
              aria-label="打开设置"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
          <p className="text-[10px] text-[var(--ink-subtle)] text-center leading-relaxed">
            数据实时存于本机 · 支持 Cloudflare 一键部署
          </p>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile / Tablet Top Header */}
        <header className="lg:hidden sticky top-0 z-30 flex items-center justify-between gap-2 px-4 py-3 bg-[var(--surface)]/92 backdrop-blur-md border-b border-[var(--border)] no-print">
          <button
            type="button"
            onClick={() => setTab('overview')}
            className="flex items-center gap-2 cursor-pointer"
          >
            <div className="w-8 h-8 rounded-xl bg-[#1E4D40] flex items-center justify-center text-[#F7F4EE] font-serif font-bold text-sm">
              拾
            </div>
            <span className="font-serif font-semibold text-base text-[var(--ink)]">拾光研习</span>
          </button>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer"
              aria-label="搜索"
            >
              <Search className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() =>
                updateSettings({ theme: state.settings.theme === 'light' ? 'dark' : 'light' })
              }
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer"
              aria-label="切换主题"
            >
              {state.settings.theme === 'light' ? <Moon className="w-4 h-4" /> : <Sun className="w-4 h-4" />}
            </button>
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-muted)] cursor-pointer"
              aria-label="设置"
            >
              <Settings className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-[1260px] mx-auto px-4 sm:px-6 lg:px-9 pt-6 sm:pt-8 pb-24 lg:pb-8">
          <AnimatePresence mode="wait">
            <motion.div
              key={tab}
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.18 }}
            >
              {tab === 'overview' && (
                <OverviewPage
                  state={state}
                  onNavigate={setTab}
                  onOpenCourse={handleOpenCourse}
                  onToggleTask={handleToggleTask}
                  onAddTask={handleAddTask}
                  onSelectGlbName={(name) => {
                    updateSettings({ customGlbName: name });
                    showToast(`已登记 3D 模型槽位：${name}`);
                  }}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}
              {tab === 'courses' && (
                <CoursesPage
                  courses={state.courses}
                  selectedCourseId={selectedCourseId}
                  materials={state.uploadedMaterials ?? []}
                  onSelectCourse={setSelectedCourseId}
                  onAddCourse={handleAddCourse}
                  onUpdateCourse={handleUpdateCourse}
                  onMoveCourse={handleMoveCourse}
                  onDeleteCourse={handleDeleteCourse}
                  onUpdateChapterMastery={handleUpdateChapterMastery}
                  onUpdateChapterNote={handleUpdateChapterNote}
                  onAddChapter={handleAddChapter}
                  onDeleteChapter={handleDeleteChapter}
                  onAddMaterial={handleAddMaterial}
                  onUpdateMaterialNote={handleUpdateMaterialNote}
                  onDeleteMaterial={handleDeleteMaterial}
                  onExtractTextToFlashcards={handleExtractTextToFlashcards}
                  onFindResourcesForCourse={handleFindResourcesForCourse}
                  onNavigate={setTab}
                />
              )}
              {tab === 'flashcards' && (
                <FlashcardsPage
                  courses={state.courses}
                  flashcards={state.flashcards}
                  onRateCard={handleRateCard}
                  onAddCards={handleAddCards}
                  onDeleteCard={handleDeleteCard}
                />
              )}
              {tab === 'quiz' && (
                <QuizPage
                  courses={state.courses}
                  questions={state.questions}
                  mistakes={state.mistakes}
                  onAddMistake={handleAddMistake}
                  onToggleMistakeResolved={handleToggleMistakeResolved}
                  onUpdateMistakeReflection={handleUpdateMistakeReflection}
                  onDeleteMistake={handleDeleteMistake}
                />
              )}
              {tab === 'formulas' && (
                <FormulasPage
                  courses={state.courses}
                  formulas={state.formulas}
                  studentLabel={[
                    state.settings.studentName,
                    state.settings.school,
                    state.settings.major,
                    state.settings.grade,
                  ]
                    .filter((x) => x && !x.includes('点击编辑'))
                    .join(' · ')}
                  onTogglePin={handleTogglePinFormula}
                  onAddFormula={handleAddFormula}
                />
              )}
              {tab === 'planner' && (
                <PlannerPage
                  courses={state.courses}
                  tasks={state.tasks}
                  focusSessions={state.focusSessions}
                  onToggleTask={handleToggleTask}
                  onAddTask={handleAddTask}
                  onDeleteTask={handleDeleteTask}
                  onCompleteFocus={handleCompleteFocus}
                />
              )}
              {tab === 'resources' && (
                <ResourcesPage
                  courses={state.courses}
                  focusCourseId={resourceFocusCourseId}
                  school={state.settings.school}
                  major={state.settings.major}
                  savedIds={state.savedResourceIds ?? []}
                  materials={state.uploadedMaterials ?? []}
                  onSelectFocusCourse={setResourceFocusCourseId}
                  onToggleSave={handleToggleSaveResource}
                  onAddMaterial={handleAddMaterial}
                  onUpdateMaterialNote={handleUpdateMaterialNote}
                  onDeleteMaterial={handleDeleteMaterial}
                  onExtractTextToFlashcards={handleExtractTextToFlashcards}
                  hasCanvaPoster={false}
                />
              )}
              {tab === 'tutor' && (
                <TutorPage
                  state={state}
                  onAddMessage={handleAddTutorMessage}
                  onClearMessages={handleClearTutorMessages}
                  onAddFlashcards={handleAddCards}
                  onUpdateSettings={updateSettings}
                  onOpenSettings={() => setSettingsOpen(true)}
                />
              )}
            </motion.div>
          </AnimatePresence>
        </main>
      </div>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="移动端导航"
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 flex items-center justify-between gap-0.5 px-1 py-1.5 bg-[var(--surface)]/95 backdrop-blur-md border-t border-[var(--border)] overflow-x-auto no-print"
      >
        {NAV_ITEMS.map((item) => {
          const active = tab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              className={`flex-1 min-w-[44px] flex flex-col items-center gap-0.5 px-1 py-1 rounded-xl text-[9.5px] whitespace-nowrap cursor-pointer ${
                active ? 'text-[var(--pine)] font-semibold' : 'text-[var(--ink-subtle)]'
              }`}
            >
              <item.icon className="w-4 h-4 shrink-0" />
              <span>{item.short}</span>
            </button>
          );
        })}
      </nav>

      {/* Global Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <div
            className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4 bg-black/40 backdrop-blur-xs no-print"
            onClick={() => setSearchOpen(false)}
          >
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl overflow-hidden"
            >
              <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border)]">
                <Search className="w-4 h-4 text-[var(--ink-subtle)]" />
                <input
                  autoFocus
                  type="text"
                  value={globalQuery}
                  onChange={(e) => setGlobalQuery(e.target.value)}
                  placeholder="搜索课程、公式、泰勒、正定、二叉树..."
                  className="flex-1 bg-transparent text-sm text-[var(--ink)] outline-none"
                />
                <button
                  type="button"
                  onClick={() => setSearchOpen(false)}
                  className="p-1 rounded-lg text-[var(--ink-subtle)] hover:bg-[var(--bg-soft)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="max-h-72 overflow-y-auto p-2">
                {!globalQuery.trim() ? (
                  <div className="p-6 text-center text-xs text-[var(--ink-subtle)]">
                    输入关键词快速直达任意课程、公式卡片或闪卡队列
                  </div>
                ) : searchResults.length === 0 ? (
                  <div className="p-6 text-center text-xs text-[var(--ink-subtle)]">未找到相关结果</div>
                ) : (
                  searchResults.map((hit) => (
                    <button
                      key={hit.id}
                      type="button"
                      onClick={() => {
                        hit.onGo();
                        setSearchOpen(false);
                        setGlobalQuery('');
                      }}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-[var(--bg-soft)] text-left cursor-pointer"
                    >
                      <div className="min-w-0">
                        <div className="text-sm text-[var(--ink)] truncate">{hit.title}</div>
                        <div className="text-[11px] text-[var(--ink-subtle)] truncate">{hit.subtitle}</div>
                      </div>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-[var(--pine-soft)] text-[var(--pine)] shrink-0">
                        {hit.kind}
                      </span>
                    </button>
                  ))
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      {/* Settings Modal */}
      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={state.settings}
        onUpdateSettings={updateSettings}
        onExport={() => {
          exportStateJson(state);
          showToast('备份已导出（已自动脱敏 API Key）');
        }}
        onImport={handleImportJson}
        onReset={handleReset}
      />

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            className="fixed bottom-20 lg:bottom-6 right-5 z-50 px-4 py-2.5 rounded-xl bg-[#1E1C18] dark:bg-[#F1ECE3] text-[#F7F4EE] dark:text-[#151816] text-xs font-medium shadow-lg no-print"
          >
            {toast}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
