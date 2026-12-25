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
  ChevronUp,
  ChevronDown,
  Layers,
  CheckCircle2,
  Paperclip,
  Compass,
  Pencil,
} from 'lucide-react';
import {
  ChapterMastery,
  Course,
  CourseColorKey,
  NavTab,
  UploadedMaterialMeta,
} from '../types';
import { COURSE_PALETTE, MASTERY_META, MASTERY_ORDER } from '../lib/colors';
import { daysUntil, formatMinutes, formatShortDate } from '../lib/dates';
import { getCourseMastery } from '../lib/storage';
import { CourseMaterialsPanel } from '../components/CourseMaterialsPanel';

interface CoursesPageProps {
  courses: Course[];
  selectedCourseId: string | null;
  materials: UploadedMaterialMeta[];
  onSelectCourse: (id: string | null) => void;
  onAddCourse: (course: Omit<Course, 'id' | 'studiedMinutes'>) => void;
  onUpdateCourse: (courseId: string, patch: Partial<Omit<Course, 'id' | 'chapters'>>) => void;
  onMoveCourse: (courseId: string, direction: 'up' | 'down') => void;
  onDeleteCourse: (id: string) => void;
  onUpdateChapterMastery: (courseId: string, chapterId: string, mastery: ChapterMastery) => void;
  onUpdateChapterNote: (courseId: string, chapterId: string, note: string) => void;
  onAddChapter: (courseId: string, title: string, summary: string, weight: number) => void;
  onDeleteChapter: (courseId: string, chapterId: string) => void;
  onAddMaterial: (meta: UploadedMaterialMeta) => void;
  onUpdateMaterialNote: (id: string, note: string) => void;
  onDeleteMaterial: (id: string) => void;
  onExtractTextToFlashcards: (courseId: string, text: string, title: string) => void;
  onFindResourcesForCourse: (courseId: string) => void;
  onNavigate: (tab: NavTab) => void;
}

const COLOR_OPTIONS: CourseColorKey[] = ['pine', 'slate', 'amber', 'brass', 'plum'];

export function CoursesPage({
  courses,
  selectedCourseId,
  materials,
  onSelectCourse,
  onAddCourse,
  onUpdateCourse,
  onMoveCourse,
  onDeleteCourse,
  onUpdateChapterMastery,
  onUpdateChapterNote,
  onAddChapter,
  onDeleteChapter,
  onAddMaterial,
  onUpdateMaterialNote,
  onDeleteMaterial,
  onExtractTextToFlashcards,
  onFindResourcesForCourse,
  onNavigate,
}: CoursesPageProps) {
  const [innerTab, setInnerTab] = useState<'syllabus' | 'files'>('syllabus');
  const [showAddCourse, setShowAddCourse] = useState(false);
  const [newName, setNewName] = useState('');
  const [newShort, setNewShort] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newTeacher, setNewTeacher] = useState('');
  const [newDate, setNewDate] = useState('2027-01-12');
  const [newTime, setNewTime] = useState('09:00 - 11:00');
  const [newLocation, setNewLocation] = useState('教一楼 301');
  const [newCredits, setNewCredits] = useState(3);
  const [newColor, setNewColor] = useState<CourseColorKey>('pine');

  const [newChapTitle, setNewChapTitle] = useState('');
  const [newChapWeight, setNewChapWeight] = useState(20);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [editingCourse, setEditingCourse] = useState(false);

  const activeCourse =
    courses.find((c) => c.id === selectedCourseId) ?? courses[0] ?? null;
  const activeMaterialsCount = activeCourse
    ? materials.filter((m) => m.courseId === activeCourse.id).length
    : 0;

  const handleCreateCourse = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    onAddCourse({
      name: newName.trim(),
      shortName: newShort.trim() || newName.trim().slice(0, 4),
      code: newCode.trim() || 'EXAM',
      teacher: newTeacher.trim() || '任课教师',
      credits: newCredits,
      examDate: newDate,
      examTime: newTime,
      location: newLocation.trim() || '待公布',
      targetScore: 88,
      color: newColor,
      overviewNote: '点击「编辑科目」填写老师划重点范围，或切到「文件与往年题」上传 PDF 与试卷照片。',
      chapters: [
        {
          id: `ch-${Date.now()}-1`,
          title: '第一章 核心概念与高频公式',
          summary: '梳理课程核心定义、高频公式与历年真题题型分布。',
          weight: 50,
          estHours: 3,
          mastery: 'unstarted',
          keyPoints: ['基础定义辨析', '课后必做习题'],
          notes: '',
        },
        {
          id: `ch-${Date.now()}-2`,
          title: '第二章 综合应用与压轴题型',
          summary: '整理综合大题步骤模板与常见扣分点。',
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
    setNewTeacher('');
    setShowAddCourse(false);
  };

  const handleCreateChapter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeCourse || !newChapTitle.trim()) return;
    onAddChapter(activeCourse.id, newChapTitle.trim(), '自主补充重点章节', newChapWeight);
    setNewChapTitle('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Banner */}
      <div className="editorial-card rounded-3xl overflow-hidden grid grid-cols-1 md:grid-cols-12 items-stretch">
        <div className="md:col-span-8 p-6 sm:p-7 flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="eyebrow">COURSES, SYLLABUS &amp; VAULT</div>
            <h1 className="display-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)] mt-1">
              我的考试科目与课件库
            </h1>
            <p className="text-sm text-[var(--ink-muted)] mt-1.5 leading-relaxed">
              自由增删、排序与修改科目信息；每个科目都内置独立的文件与往年真题上传空间。
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowAddCourse(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium hover:opacity-92 transition-opacity cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            添加考试科目
          </button>
        </div>
        <div className="md:col-span-4 relative min-h-[120px] bg-[#F7F4EE] border-t md:border-t-0 md:border-l border-[var(--border)]">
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
          {courses.map((course, idx) => {
            const mastery = getCourseMastery(course);
            const days = daysUntil(course.examDate);
            const pal = COURSE_PALETTE[course.color];
            const isSelected = activeCourse?.id === course.id;
            const fileCount = materials.filter((m) => m.courseId === course.id).length;
            return (
              <div
                key={course.id}
                onClick={() => {
                  onSelectCourse(course.id);
                  setConfirmDeleteId(null);
                  setEditingCourse(false);
                }}
                className={`editorial-card rounded-2xl p-4 text-left transition-all cursor-pointer relative overflow-hidden ${
                  isSelected
                    ? 'ring-2 ring-[var(--pine)]/45 border-[var(--pine)]/45'
                    : 'hover:border-[var(--border-strong)]'
                }`}
              >
                <div className={`absolute top-0 inset-x-0 h-[2.5px] ${pal.bar} opacity-80`} />
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10.5px] font-mono text-[var(--ink-subtle)]">{course.code}</span>
                      {fileCount > 0 && (
                        <span className="inline-flex items-center gap-0.5 text-[10px] text-[var(--pine)]">
                          <Paperclip className="w-2.5 h-2.5" />
                          {fileCount}
                        </span>
                      )}
                    </div>
                    <div className="display-serif font-semibold text-base text-[var(--ink)] mt-0.5 truncate">
                      {course.name}
                    </div>
                  </div>
                  <div className="flex items-center gap-0.5 shrink-0" onClick={(e) => e.stopPropagation()}>
                    <button
                      type="button"
                      disabled={idx === 0}
                      onClick={() => onMoveCourse(course.id, 'up')}
                      className="p-1 rounded hover:bg-[var(--bg-soft)] text-[var(--ink-subtle)] disabled:opacity-25 cursor-pointer"
                      aria-label="上移科目"
                    >
                      <ChevronUp className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={idx === courses.length - 1}
                      onClick={() => onMoveCourse(course.id, 'down')}
                      className="p-1 rounded hover:bg-[var(--bg-soft)] text-[var(--ink-subtle)] disabled:opacity-25 cursor-pointer"
                      aria-label="下移科目"
                    >
                      <ChevronDown className="w-3.5 h-3.5" />
                    </button>
                    <ChevronRight
                      className={`w-4 h-4 transition-transform ${
                        isSelected ? 'text-[var(--pine)] translate-x-0.5' : 'text-[var(--ink-subtle)]'
                      }`}
                    />
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between text-[11px] text-[var(--ink-muted)]">
                  <span>
                    {formatShortDate(course.examDate)}（{days >= 0 ? `剩 ${days} 天` : '已考'}）
                  </span>
                  <span className="font-mono font-semibold tabular-nums text-[var(--ink)]">{mastery}%</span>
                </div>
                <div className="mt-1.5 h-1 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                  <div className={`h-full rounded-full ${pal.bar}`} style={{ width: `${mastery}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        {/* Active course workspace */}
        <div className="lg:col-span-8">
          {!activeCourse ? (
            <div className="editorial-card rounded-3xl p-12 text-center space-y-3">
              <BookOpen className="w-10 h-10 mx-auto text-[var(--ink-subtle)]" />
              <p className="text-sm text-[var(--ink-muted)]">暂无科目，点击右上角「添加考试科目」开始自定义你的期末课表。</p>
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
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full border ${COURSE_PALETTE[activeCourse.color].softBg} ${COURSE_PALETTE[activeCourse.color].text} ${COURSE_PALETTE[activeCourse.color].border}`}
                    >
                      {activeCourse.code} · {activeCourse.credits} 学分
                    </span>
                    <span className="text-xs text-[var(--ink-muted)]">{activeCourse.teacher}</span>
                  </div>
                  <h2 className="display-serif text-2xl sm:text-[1.7rem] font-semibold text-[var(--ink)] mt-2">
                    {activeCourse.name}
                  </h2>
                  <p className="text-sm text-[var(--ink-muted)] mt-1.5 leading-relaxed max-w-2xl">
                    {activeCourse.overviewNote}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEditingCourse((v) => !v)}
                    className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border text-xs font-medium cursor-pointer ${
                      editingCourse
                        ? 'bg-[var(--pine-soft)] text-[var(--pine)] border-[var(--pine)]/35'
                        : 'border-[var(--border)] text-[var(--ink-muted)] hover:bg-[var(--bg-soft)]'
                    }`}
                  >
                    <Pencil className="w-3.5 h-3.5" />
                    {editingCourse ? '收起编辑' : '编辑科目'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onFindResourcesForCourse(activeCourse.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--pine)] hover:bg-[var(--pine-soft)]/70 cursor-pointer"
                  >
                    <Compass className="w-3.5 h-3.5" />
                    找本科资料
                  </button>
                  <button
                    type="button"
                    onClick={() => onNavigate('flashcards')}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-[var(--border)] text-xs font-medium text-[var(--ink)] hover:bg-[var(--bg-soft)] cursor-pointer"
                  >
                    <Layers className="w-3.5 h-3.5 text-[var(--amber)]" />
                    刷卡
                  </button>
                  {confirmDeleteId === activeCourse.id ? (
                    <button
                      type="button"
                      onClick={() => {
                        onDeleteCourse(activeCourse.id);
                        setConfirmDeleteId(null);
                      }}
                      className="px-3 py-2 rounded-xl text-xs font-medium bg-[#AD3C35] text-white cursor-pointer"
                    >
                      确认删除
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(activeCourse.id)}
                      className="p-2 rounded-xl border border-[var(--border)] text-[var(--ink-subtle)] hover:text-[#AD3C35] hover:border-[#AD3C35]/40 cursor-pointer"
                      title="删除科目"
                      aria-label="删除科目"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>

              {/* Full inline course editor */}
              {editingCourse ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-2xl bg-[var(--bg)] border border-[var(--pine)]/30">
                  <label className="sm:col-span-2 block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">课程全称</span>
                    <input
                      type="text"
                      value={activeCourse.name}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { name: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">简称</span>
                    <input
                      type="text"
                      value={activeCourse.shortName}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { shortName: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">课程代码</span>
                    <input
                      type="text"
                      value={activeCourse.code}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { code: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs font-mono text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">任课教师</span>
                    <input
                      type="text"
                      value={activeCourse.teacher}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { teacher: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">学分</span>
                    <input
                      type="number"
                      min={0.5}
                      max={10}
                      step={0.5}
                      value={activeCourse.credits}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { credits: Number(e.target.value) || 3 })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs tabular-nums text-[var(--ink)]"
                    />
                  </label>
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
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs tabular-nums text-[var(--ink)]"
                    />
                  </label>
                  <div className="sm:col-span-2 flex flex-wrap items-center gap-1.5 self-end pb-1">
                    {COLOR_OPTIONS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => onUpdateCourse(activeCourse.id, { color: c })}
                        className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg border text-[11px] cursor-pointer ${
                          activeCourse.color === c
                            ? 'border-[var(--ink)] bg-[var(--surface)] font-medium'
                            : 'border-[var(--border)] text-[var(--ink-muted)]'
                        }`}
                      >
                        <span className={`w-2 h-2 rounded-full ${COURSE_PALETTE[c].dot}`} />
                        {COURSE_PALETTE[c].label}
                      </button>
                    ))}
                  </div>
                  <label className="sm:col-span-2 lg:col-span-3 block">
                    <span className="text-[11px] text-[var(--ink-subtle)]">复习总策略 / 老师划重点摘要</span>
                    <textarea
                      rows={2}
                      value={activeCourse.overviewNote}
                      onChange={(e) => onUpdateCourse(activeCourse.id, { overviewNote: e.target.value })}
                      className="mt-1 w-full px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--ink)]"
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

              {/* Inner tabs: Syllabus vs Files */}
              <div className="inline-flex p-1 rounded-xl bg-[var(--bg-soft)] border border-[var(--border)] text-xs">
                <button
                  type="button"
                  onClick={() => setInnerTab('syllabus')}
                  className={`px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    innerTab === 'syllabus' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  章节考纲 ({activeCourse.chapters.length})
                </button>
                <button
                  type="button"
                  onClick={() => setInnerTab('files')}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg font-medium transition-colors cursor-pointer ${
                    innerTab === 'files' ? 'bg-[var(--surface)] text-[var(--ink)] shadow-xs' : 'text-[var(--ink-muted)]'
                  }`}
                >
                  <Paperclip className="w-3.5 h-3.5" />
                  课程文件与往年题 ({activeMaterialsCount})
                </button>
              </div>

              {innerTab === 'syllabus' ? (
                <div className="space-y-3.5">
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

                        <div className="flex flex-wrap items-center gap-1.5 shrink-0">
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
                          <button
                            type="button"
                            onClick={() => onDeleteChapter(activeCourse.id, ch.id)}
                            className="p-1.5 rounded-lg text-[var(--ink-subtle)] hover:text-[#AD3C35] cursor-pointer"
                            title="删除章节"
                            aria-label="删除章节"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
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
              ) : (
                <CourseMaterialsPanel
                  courses={courses}
                  fixedCourseId={activeCourse.id}
                  materials={materials}
                  onAddMaterial={onAddMaterial}
                  onUpdateMaterialNote={onUpdateMaterialNote}
                  onDeleteMaterial={onDeleteMaterial}
                  onExtractTextToFlashcards={onExtractTextToFlashcards}
                />
              )}
            </motion.div>
          )}
        </div>
      </div>

      {/* Add Course Modal */}
      <AnimatePresence>
        {showAddCourse && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/45 backdrop-blur-xs"
            onClick={() => setShowAddCourse(false)}
          >
            <motion.form
              initial={{ opacity: 0, y: 12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 8, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleCreateCourse}
              className="w-full max-w-lg rounded-3xl bg-[var(--surface)] border border-[var(--border)] shadow-2xl p-6 space-y-4"
            >
              <div className="flex items-center justify-between">
                <h2 className="display-serif text-xl font-semibold text-[var(--ink)]">添加我的考试科目</h2>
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
                    placeholder="如：操作系统原理 / 微观经济学 / 马克思主义基本原理"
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
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm font-mono text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">任课教师</span>
                  <input
                    type="text"
                    placeholder="选填"
                    value={newTeacher}
                    onChange={(e) => setNewTeacher(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
                  />
                </label>
                <label className="block">
                  <span className="text-xs text-[var(--ink-muted)]">学分</span>
                  <input
                    type="number"
                    min={0.5}
                    max={10}
                    step={0.5}
                    value={newCredits}
                    onChange={(e) => setNewCredits(Number(e.target.value) || 3)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)] tabular-nums"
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
                <label className="sm:col-span-2 block">
                  <span className="text-xs text-[var(--ink-muted)]">考场位置</span>
                  <input
                    type="text"
                    value={newLocation}
                    onChange={(e) => setNewLocation(e.target.value)}
                    className="mt-1 w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm text-[var(--ink)]"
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
                  创建科目
                </button>
              </div>
            </motion.form>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
