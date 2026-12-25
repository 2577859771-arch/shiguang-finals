import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Plus,
  Trash2,
  MapPin,
  Clock,
  Award,
  BookOpen,
  X,
  ChevronRight,
  Layers,
  CheckCircle2,
} from 'lucide-react';
import { ChapterMastery, Course, CourseColorKey, NavTab } from '../types';
import { COURSE_PALETTE, MASTERY_META, MASTERY_ORDER } from '../lib/colors';
import { daysUntil, formatMinutes, formatShortDate } from '../lib/dates';
import { getCourseMastery } from '../lib/storage';

interface CoursesPageProps {
  courses: Course[];
  selectedCourseId: string | null;
  onSelectCourse: (id: string | null) => void;
  onAddCourse: (course: Omit<Course, 'id' | 'studiedMinutes'>) => void;
  onUpdateCourse: (courseId: string, patch: Partial<Pick<Course, 'examDate' | 'examTime' | 'location' | 'targetScore' | 'overviewNote'>>) => void;
  onDeleteCourse: (id: string) => void;
  onUpdateChapterMastery: (courseId: string, chapterId: string, mastery: ChapterMastery) => void;
  onUpdateChapterNote: (courseId: string, chapterId: string, note: string) => void;
  onAddChapter: (courseId: string, title: string, summary: string, weight: number) => void;
  onNavigate: (tab: NavTab) => void;
}

const COLOR_OPTIONS: CourseColorKey[] = ['pine', 'slate', 'amber', 'brass', 'plum'];

export function CoursesPage({
  courses,
  selectedCourseId,
  onSelectCourse,
  onAddCourse,
  onUpdateCourse,
  onDeleteCourse,
  onUpdateChapterMastery,
  onUpdateChapterNote,
  onAddChapter,
  onNavigate,
}: CoursesPageProps) {
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newDate, setNewDate] = useState('2027-01-12');
  const [newTime, setNewTime] = useState('09:00 - 11:00');
  const [newLocation, setNewLocation] = useState('教一楼 301');
  const [newCredits, setNewCredits] = useState(3);
  const [newColor, setNewColor] = useState<CourseColorKey>('pine');

  const [newChapTitle, setNewChapTitle] = useState('');
  const [newChapWeight, setNewChapWeight] = useState(20);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingExam, setEditingExam] = useState(false);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0] ?? null;

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCourse({
      name: newName.trim(),
      shortName: newShort.trim() || newName.trim().slice(0, 3),
      code: newCode.trim() || 'COURSE',
      teacher: '任课教师',
      credits: newCredits,
      examDate: newDate,
      examTime: newTime,
      location: newLocation.trim() || '待公布',
      targetScore: 88,
      color: newColor,
      overviewNote: '点击下方章节逐一标记掌握度，并在笔记区记录高频考法与老师划重点。',
      chapters: [
        {
          id: `ch-${Date.now()}-1`,
          title: '第一章 核心概念与基础框架',
          summary: '梳理课程核心定义、高频公式与历年真题题型分布。',
          weight: 50,
          estHours: 3,
          mastery: 'unstarted',
          keyPoints: ['基础定义辨析', '课后必做习题'],
          notes: '',
        },
        {
          id: `ch-${Date.now()}-2`,
          title: '第二章 综合应用与压轴大题',
          summary: '整理综合计算题步骤模板与常见扣分点。',
          weight: 50,
          estHours: 4,
          mastery: 'unstarted',
          keyPoints: ['历年真题高频大题', '答题规范'],
          notes: '',
        },
      ],
    });
    setNewName('');
    setNewShort('');
    setNewCode('');
    setShowAddCourse(false);
  };

  const handleCreateChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !newChapTitle.trim()) return;
    onAddChapter(activeCourse.id, newChapTitle.trim(), '自主补充重点章节', newChapWeight);
    setNewChapTitle('');
  };

  return (
    <div className="space-y-5 pb-8">
      {/* Editorial Banner */}
      <div className="editorial-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
              课程考纲与掌握度
            </h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1">
              逐章跟踪复习状态，点击「编辑考务」可随时修改真实考试日期、时段与考场。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCourse(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            新增课程
          </button>
        </div>
        <div className="md:col-span-4 relative min-h-[115px] bg-[#F7F4EE] border-t md:border-t-0 md:border-l border-[var(--border)]">
          <img
            src="./assets/courses-atelier.jpg"
            alt="温暖亚麻桌面的几何卡片、黄铜圆规与墨水瓶静物"
            className="w-full h-full object-cover"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Course list rail */}
        <div className="lg:col-span-4 space-y-2.5">
          {courses.map((course) => {
            const mastery = getCourseMastery(course);
            const days = daysUntil(course.examDate);
            const pal = COURSE_PALETTE[course.color];
            const isSelected = activeCourse?.id === course.id;
            return (
              <button
                key={course.id}
                type="button"
                onClick={() => {
                  onSelectCourse(course.id);
                  setConfirmDeleteId(null);
                }}
                className={`w-full editorial-card rounded-2xl p-4 text-left transition-all cursor-pointer ${
                  isSelected
                    ? 'ring-2 ring-[var(--pine)]/50 border-[var(--pine)]/50'
                    : 'hover:border-[var(--border-strong)]'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className={`w-2.5 h-2.5 rounded-full ${pal.dot} shrink-0`} />
                      <span className="text-[11px] font-mono text-[var(--ink-subtle)]">{course.code}</span>
                    </div>
                    <div className="font-serif font-semibold text-base text-[var(--ink)] mt-1 truncate">
                      {course.name}
                    </div>
                  </div>
                  <ChevronRight
                    className={`w-4 h-4 mt-1 shrink-0 transition-transform ${
                      isSelected ? 'text-[var(--pine)] translate-x-0.5' : 'text-[var(--ink-subtle)]'
                    }`}
                  />
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                  <span>{formatShortDate(course.examDate)}（{days >= 0 ? `剩${days}天` : '已考'}）</span>
                  <span className="font-semibold tabular-nums text-[var(--ink)]">{mastery}%</span>
                </div>
                <div className="mt-1.5 h-1.5 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                  <div className={`h-full rounded-full ${pal.bar}`} style={{ width: `${mastery}%` }} />
                </div>
              </button>
            );
          })}
        </div>

        {/* Active course workspace */}
        <div className="lg:col-span-8">
          {!activeCourse ? (
            <div className="editorial-card rounded-2xl p-12 text-center">
              <BookOpen className="w-10 h-10 mx-auto text-[var(--ink-subtle)]" />
              <p className="text-sm text-[var(--ink-muted)] mt-3">暂无课程，点击右上角「新增课程」开始规划。</p>
            </div>
          ) : (
            <motion.div
              key={activeCourse.id}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="editorial-card rounded-3xl p-6 sm:p-7 space-y-6"
            >
              {/* Header */}
              <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[var(--border)]">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${COURSE_PALETTE[activeCourse.color].softBg} ${COURSE_PALETTE[activeCourse.color].text} ${COURSE_PALETTE[activeCourse.color].border}`}
                    >
                      {activeCourse.code} · {activeCourse.credits} 学分
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">{activeCourse.teacher}</span>
                  </div>
                  <h2 className="font-serif text-2xl font-semibold text-[var(--ink)] mt-2">
                    {activeCourse.name}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)] mt-1.5 leading-relaxed max-w-2xl">
                    {activeCourse.overviewNote}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingExam((v) => !v)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--ink-muted)] hover:bg-[var(--bg-soft)] cursor-pointer"
                  >
                    {editingExam ? '完成编辑' : '编辑考务'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('flashcards')}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[var(--border-strong)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-[var(--pine)]" />
                    去刷闪卡
                  </button>
                  {courses.length > 1 &&
                    (confirmDeleteId === activeCourse.id ? (
                      <button
                        type="button"
                        onClick={() => {
                          onDeleteCourse(activeCourse.id);
                          setConfirmDeleteId(null);
                        }}
                        className="px-3 py-2 rounded-xl text-xs font-medium bg-[#B4423B] text-white cursor-pointer"
                      >
                        确认删除
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmDeleteId(activeCourse.id)}
                        className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-subtle)] hover:text-[#B4423B] hover:border-[#B4423B]/40 cursor-pointer"
                        title="删除课程"
                        aria-label="删除课程"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    ))}
                </div>
              </div>

              {/* Meta strip (editable inline) */}
              {editingExam ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 p-4 rounded-2xl bg-[var(--bg)] border border-[var(--pine)]/30">
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">考试日期</span>
                    <input
                      type="date"
                      value={activeCourse.examDate}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { examDate: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">考试时段</span>
                    <input
                      type="text"
                      value={activeCourse.examTime}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { examTime: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">考场位置</span>
                    <input
                      type="text"
                      value={activeCourse.location}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { location: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">目标分数</span>
                    <input
                      type="number"
                      min={60}
                      max={100}
                      value={activeCourse.targetScore}
                      onChange={(e) =>
                        onUpdateCourse(activeCourse.id, {
                          targetScore: Math.max(60, Math.min(100, Number(e.target.value) || 85)),
                        })
                      }
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)] tabular-nums"
                    />
                  </label>
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  {[
                    { icon: Clock, label: '考试时间', val: `${formatShortDate(activeCourse.examDate)} ${activeCourse.examTime}` },
                    { icon: MapPin, label: '考场地点', val: activeCourse.location },
                    { icon: Award, label: '目标分数', val: `${activeCourse.targetScore} 分` },
                    { icon: CheckCircle2, label: '累计投入', val: formatMinutes(activeCourse.studiedMinutes) },
                  ].map((item) => (
                    <div key={item.label} className="p-3 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
                      <div className="flex items-center gap-1.5 text-[11px] text-[var(--ink-subtle)]">
                        <item.icon className="w-3.5 h-3.5" />
                        {item.label}
                      </div>
                      <div className="text-xs sm:text-[13px] font-medium text-[var(--ink)] mt-1 truncate">
                        {item.val}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Chapters */}
              <div className="space-y-3.5">
                <h3 className="font-serif text-lg font-semibold text-[var(--ink)]">章节考纲清单</h3>
                {activeCourse.chapters.map((ch) => (
                  <div
                    key={ch.id}
                    className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--bg)]/50 space-y-3"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-semibold text-sm sm:text-[15px] text-[var(--ink)]">{ch.title}</h4>
                          <span className="text-[11px] font-mono px-2 py-0.5 rounded-full bg-[var(--surface)] border border-[var(--border)] text-[var(--ink-muted)] tabular-nums">
                            考权 {ch.weight}%
                          </span>
                        </div>
                        <p className="text-xs text-[var(--ink-muted)] mt-1 leading-relaxed">{ch.summary}</p>
                      </div>

                      <div className="flex flex-wrap gap-1.5 shrink-0">
                        {MASTERY_ORDER.map((mKey) => {
                          const meta = MASTERY_META[mKey];
                          const active = ch.mastery === mKey;
                          return (
                            <button
                              key={mKey}
                              type="button"
                              onClick={() => onUpdateChapterMastery(activeCourse.id, ch.id, mKey)}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-all cursor-pointer ${
                                active
                                  ? meta.badgeClass
                                  : 'border-[var(--border)] text-[var(--ink-subtle)] bg-[var(--surface)] hover:text-[var(--ink)]'
                              }`}
                            >
                              {meta.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {ch.keyPoints.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {ch.keyPoints.map((kp) => (
                          <span
                            key={kp}
                            className="text-[11px] px-2.5 py-0.5 rounded-md bg-[var(--surface)] border border-[var(--border)] text-[var(--ink-muted)]"
                          >
                            • {kp}
                          </span>
                        ))}
                      </div>
                    )}

                    <label className="block">
                      <span className="text-[11px] text-[var(--ink-subtle)]">我的复习批注（自动保存）</span>
                      <textarea
                        rows={2}
                        value={ch.notes}
                        onChange={(e) => onUpdateChapterNote(activeCourse.id, ch.id, e.target.value)}
                        placeholder="写下老师强调的考点、常错步骤或页码提示..."
                        className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)] resize-none leading-relaxed"
                      />
                    </label>
                  </div>
                ))}

                {/* Add Chapter Form */}
                <form
                  onSubmit={handleCreateChapter}
                  className="p-3.5 rounded-2xl border border-dashed border-[var(--border-strong)] flex flex-wrap gap-2 items-center"
                >
                  <input
                    type="text"
                    placeholder="添加新章节（如：第五章 傅里叶级数）"
                    value={newChapTitle}
                    onChange={(e) => setNewChapTitle(e.target.value)}
                    className="flex-1 min-w-[200px] px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                  />
                  <label className="flex items-center gap-1.5 text-xs text-[var(--ink-muted)]">
                    考权%
                    <input
                      type="number"
                      min={5}
                      max={100}
                      value={newChapWeight}
                      onChange={(e) => setNewChapWeight(Number(e.target.value) || 15)}
                      className="w-16 px-2 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)] tabular-nums"
                    />
                  </label>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1 px-3.5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    添加章节
                  </button>
                </form>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      {/* Add Course Modal */}
      <AnimatePresence>
        {showAddCourse && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowAddCourse(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateCourse}
              className="w-full max-w-lg rounded-2xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">新增期末课程</h2>
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="p-1.5 rounded-full hover:bg-[var(--bg-soft)] text-[var(--ink-muted)] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[var(--ink-muted)]">课程全称 *</span>
                  <input
                    required
                    type="text"
                    placeholder="如：操作系统原理"
                    value={newName}
                    onChange={(e) => setNewName(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">简称</span>
                  <input
                    type="text"
                    placeholder="如：OS"
                    value={newShort}
                    onChange={(e) => setNewShort(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">课程代码</span>
                  <input
                    type="text"
                    placeholder="如：CS302"
                    value={newCode}
                    onChange={(e) => setNewCode(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] font-mono"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">考试日期</span>
                  <input
                    type="date"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">考试时段</span>
                  <input
                    type="text"
                    value={newTime}
                    onChange={(e) => setNewTime(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">考场位置</span>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">学分</span>
                  <input
                    type="number"
                    min={1}
                    max={8}
                    step={0.5}
                    value={newCredits}
                    onChange={(e) => setNewCredits(Number(e.target.value) || 3)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] tabular-nums"
                  />
                </label>
              </div>

              <div>
                <span className="text-xs text-[var(--ink-muted)]">主题墨色</span>
                <div className="flex flex-wrap gap-2 mt-1.5">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setNewColor(c)}
                      className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs cursor-pointer ${
                        newColor === c
                          ? 'border-[var(--ink)] bg-[var(--bg-soft)] font-medium'
                          : 'border-[var(--border)] text-[var(--ink-muted)]'
                      }`}
                    >
                      <span className={`w-2.5 h-2.5 rounded-full ${COURSE_PALETTE[c].dot}`} />
                      {COURSE_PALETTE[c].label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddCourse(false)}
                  className="px-4 py-2 rounded-xl border border-[var(--border)] text-sm text-[var(--ink-muted)] cursor-pointer"
                >
                  取消
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium cursor-pointer"
                >
                  创建课程
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
