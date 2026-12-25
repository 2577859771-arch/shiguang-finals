import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  ArrowRight,
  Calendar,
  Check,
  Clock,
  Flame,
  Layers,
  Plus,
  Target,
  TrendingUp,
  GraduationCap,
} from 'lucide-react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  Cell,
} from 'recharts';
import { AppState, NavTab } from '../types';
import { COURSE_PALETTE } from '../lib/colors';
import {
  addDaysISO,
  daysUntil,
  formatMinutes,
  formatShortDate,
  formatWeekday,
  getGreeting,
  isSameDay,
  todayISO,
} from '../lib/dates';
import { getCourseMastery, getOverallMastery, getPriorityScore } from '../lib/storage';
import { isCardDue } from '../lib/sm2';
import { ProgressRing } from '../components/ProgressRing';

interface OverviewPageProps {
  state: AppState;
  onNavigate: (tab: NavTab) => void;
  onOpenCourse: (courseId: string) => void;
  onToggleTask: (taskId: string) => void;
  onAddTask: (courseId: string, title: string, minutes: number, priority: 'high' | 'medium' | 'low') => void;
  onSelectGlbName: (name: string) => void;
  onOpenSettings: () => void;
}

import { DeskCompanionCard } from '../components/DeskCompanionCard';

function useLiveCountdown(targetDate: string, targetTime: string) {
  const parseTarget = () => {
    const [y, m, d] = targetDate.split('-').map(Number);
    const startPart = targetTime.split('-')[0]?.trim() || '09:00';
    const [hh, mm] = startPart.split(':').map(Number);
    return new Date(y, (m || 1) - 1, d || 1, hh || 9, mm || 0, 0).getTime();
  };

  const [diffMs, setDiffMs] = useState(() => Math.max(0, parseTarget() - Date.now()));

  useEffect(() => {
    const targetMs = parseTarget();
    const tick = () => setDiffMs(Math.max(0, targetMs - Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [targetDate, targetTime]);

  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const mins = Math.floor((totalSec % 3600) / 60);
  const secs = totalSec % 60;
  return { days, hours, mins, secs };
}

export function OverviewPage({
  state,
  onNavigate,
  onOpenCourse,
  onToggleTask,
  onAddTask,
  onSelectGlbName,
  onOpenSettings,
}: OverviewPageProps) {
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [newTaskCourse, setNewTaskCourse] = useState(state.courses[0]?.id ?? '');

  const today = todayISO();

  const sortedByExam = useMemo(
    () =>
      [...state.courses].sort((a, b) => daysUntil(a.examDate) - daysUntil(b.examDate)),
    [state.courses],
  );
  const nearestExam = sortedByExam.find((c) => daysUntil(c.examDate) >= 0) ?? sortedByExam[0];
  const nearestDays = nearestExam ? Math.max(0, daysUntil(nearestExam.examDate)) : 0;
  const liveClock = useLiveCountdown(
    nearestExam?.examDate ?? today,
    nearestExam?.examTime ?? '09:00 - 11:00',
  );

  const overallMastery = useMemo(() => getOverallMastery(state.courses), [state.courses]);
  const dueCardsCount = useMemo(
    () => state.flashcards.filter((c) => isCardDue(c)).length,
    [state.flashcards],
  );
  const openMistakesCount = useMemo(
    () => state.mistakes.filter((m) => !m.resolved).length,
    [state.mistakes],
  );
  const todayFocusMinutes = useMemo(
    () =>
      state.focusSessions
        .filter((s) => isSameDay(s.completedAt, today))
        .reduce((sum, s) => sum + s.minutes, 0),
    [state.focusSessions, today],
  );
  const goalProgress = Math.min(
    100,
    Math.round((todayFocusMinutes / Math.max(1, state.settings.dailyGoalMinutes)) * 100),
  );

  const weeklyData = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const dateStr = addDaysISO(i - 6);
      const mins = state.focusSessions
        .filter((s) => isSameDay(s.completedAt, dateStr))
        .reduce((sum, s) => sum + s.minutes, 0);
      return {
        label: i === 6 ? '今天' : formatWeekday(dateStr),
        date: formatShortDate(dateStr),
        minutes: mins,
        isToday: i === 6,
      };
    });
  }, [state.focusSessions]);

  const weeklyTotal = weeklyData.reduce((acc, d) => acc + d.minutes, 0);
  const topPriorityCourse = useMemo(
    () => [...state.courses].sort((a, b) => getPriorityScore(b) - getPriorityScore(a))[0],
    [state.courses],
  );

  const todayTasks = useMemo(
    () => state.tasks.filter((t) => t.date === today || (!t.done && t.date < today)),
    [state.tasks, today],
  );

  const handleQuickAdd = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newTaskTitle.trim();
    if (!trimmed) return;
    onAddTask(newTaskCourse || state.courses[0]?.id || '', trimmed, 30, 'medium');
    setNewTaskTitle('');
  };

  return (
    <div className="space-y-6 pb-8">
      {/* Editorial Hero Banner */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35 }}
        className="editorial-card rounded-3xl overflow-hidden grid grid-cols-1 lg:grid-cols-12"
      >
        <div className="lg:col-span-7 p-6 sm:p-8 lg:p-9 flex flex-col justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={onOpenSettings}
                className="inline-flex items-center gap-1.5 text-xs font-medium px-3 py-1 rounded-full bg-[var(--pine-soft)] text-[var(--pine)] hover:opacity-85 transition-opacity cursor-pointer"
                title="点击编辑学校、专业与年级"
              >
                <GraduationCap className="w-3.5 h-3.5" />
                {[state.settings.school, state.settings.major, state.settings.grade]
                  .filter(Boolean)
                  .join(' · ')}
              </button>
              <span className="inline-flex items-center gap-1 text-xs text-[var(--ink-muted)] px-2.5 py-1 rounded-full bg-[var(--bg-soft)]">
                <Flame className="w-3.5 h-3.5 text-[var(--amber)]" />
                已连续打卡 <strong className="text-[var(--ink)] tabular-nums">{state.streakDays}</strong> 天
              </span>
            </div>

            <div className="eyebrow mt-4">{state.settings.semesterLabel}</div>
            <h1 className="display-serif text-3xl sm:text-4xl lg:text-[2.45rem] font-semibold text-[var(--ink)] leading-[1.18] mt-1.5">
              {state.settings.studentName}，{getGreeting()}
            </h1>
            <p className="text-sm sm:text-[15px] text-[var(--ink-muted)] leading-relaxed mt-2.5 max-w-xl">
              {nearestExam ? (
                <>
                  距离最近一场考试{' '}
                  <strong className="text-[var(--ink)] font-semibold">{nearestExam.name}</strong>{' '}
                  还有{' '}
                  <strong className="text-[var(--amber)] font-serif text-lg tabular-nums">
                    {nearestDays}
                  </strong>{' '}
                  天（{formatShortDate(nearestExam.examDate)} {nearestExam.examTime} · {nearestExam.location}）。
                  {topPriorityCourse && (
                    <>
                      今日系统建议优先投入{' '}
                      <strong className="text-[var(--pine)]">{topPriorityCourse.shortName}</strong>。
                    </>
                  )}
                </>
              ) : (
                '点击「课程考纲」添加你的第一门期末课程，系统将自动计算每日冲刺优先级。'
              )}
            </p>
            {nearestExam && (
              <div className="mt-4 inline-flex flex-wrap items-center gap-2 sm:gap-2.5 p-2.5 pr-4 rounded-2xl bg-[var(--bg)]/85 border border-[var(--border)]">
                <span className="text-[11px] font-medium px-2.5 py-1 rounded-xl bg-[var(--amber-soft)] text-[var(--amber)]">
                  首考倒计时
                </span>
                {[
                  { v: String(liveClock.days).padStart(2, '0'), u: '天' },
                  { v: String(liveClock.hours).padStart(2, '0'), u: '时' },
                  { v: String(liveClock.mins).padStart(2, '0'), u: '分' },
                  { v: String(liveClock.secs).padStart(2, '0'), u: '秒' },
                ].map((seg, i) => (
                  <span key={seg.u} className="inline-flex items-baseline gap-0.5">
                    {i > 0 && <span className="text-[var(--ink-subtle)] mr-1 font-mono">:</span>}
                    <span className="font-mono text-lg sm:text-xl font-semibold text-[var(--ink)] tabular-nums">
                      {seg.v}
                    </span>
                    <span className="text-[10px] text-[var(--ink-muted)]">{seg.u}</span>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="mt-5 flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('flashcards')}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-sm font-medium shadow-sm hover:opacity-92 transition-all cursor-pointer"
            >
              <Layers className="w-4 h-4" />
              复习今日闪卡 ({dueCardsCount})
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[var(--border-strong)] text-[var(--ink)] text-sm font-medium hover:bg-[var(--bg-soft)] transition-colors cursor-pointer"
            >
              <Clock className="w-4 h-4 text-[var(--amber)]" />
              开启沉浸番茄钟
            </button>
            <button
              type="button"
              onClick={() => onNavigate('quiz')}
              className="inline-flex items-center gap-1.5 px-3 py-2.5 rounded-xl text-sm text-[var(--ink-muted)] hover:text-[var(--ink)] hover:bg-[var(--bg-soft)] transition-colors cursor-pointer"
            >
              抽一套自测卷
            </button>
          </div>
        </div>

        <div className="lg:col-span-5 relative min-h-[210px] lg:min-h-full bg-[#F7F4EE] border-t lg:border-t-0 lg:border-l border-[var(--border)]">
          <img
            src="./assets/hero-desk.jpg"
            alt="阳光下的大学图书馆期末备考书桌插画"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#1E1C18]/30 via-transparent to-transparent pointer-events-none" />
          <div className="absolute bottom-3.5 left-3.5 right-3.5 flex items-center justify-between gap-2 px-3.5 py-2.5 rounded-xl bg-[var(--surface)]/88 backdrop-blur-md border border-[var(--border)]">
            <div className="min-w-0">
              <div className="text-[11px] text-[var(--ink-subtle)]">今日专注目标</div>
              <div className="text-sm font-semibold text-[var(--ink)] tabular-nums">
                {formatMinutes(todayFocusMinutes)} / {formatMinutes(state.settings.dailyGoalMinutes)}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <div className="w-20 h-2 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                <div
                  className="h-full rounded-full bg-[var(--pine)] transition-all duration-500"
                  style={{ width: `${goalProgress}%` }}
                />
              </div>
              <span className="text-xs font-mono font-semibold text-[var(--pine)] tabular-nums">
                {goalProgress}%
              </span>
            </div>
          </div>
        </div>
      </motion.section>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 sm:gap-4">
        {[
          {
            label: '距首场考试',
            value: `${nearestDays}`,
            unit: '天',
            hint: nearestExam ? `${nearestExam.shortName} · ${formatShortDate(nearestExam.examDate)}` : '待添加',
            accent: 'text-[var(--amber)]',
            bg: 'bg-[var(--amber-soft)]',
            icon: Calendar,
            tab: 'courses' as NavTab,
          },
          {
            label: '加权总掌握度',
            value: `${overallMastery}`,
            unit: '%',
            hint: `共 ${state.courses.length} 门课程考纲`,
            accent: 'text-[var(--pine)]',
            bg: 'bg-[var(--pine-soft)]',
            icon: Target,
            tab: 'courses' as NavTab,
          },
          {
            label: '今日到期闪卡',
            value: `${dueCardsCount}`,
            unit: '张',
            hint: `SM-2 算法 · 共 ${state.flashcards.length} 张`,
            accent: 'text-[#314A60] dark:text-[#98BCD9]',
            bg: 'bg-[#E7EEF4] dark:bg-[#1F2C36]',
            icon: Layers,
            tab: 'flashcards' as NavTab,
          },
          {
            label: '待攻克错题',
            value: `${openMistakesCount}`,
            unit: '题',
            hint: `本周已专注 ${formatMinutes(weeklyTotal)}`,
            accent: 'text-[#8B6823] dark:text-[#E1C47E]',
            bg: 'bg-[var(--brass-soft)]',
            icon: TrendingUp,
            tab: 'quiz' as NavTab,
          },
        ].map((kpi, idx) => (
          <motion.button
            key={kpi.label}
            type="button"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: idx * 0.05 }}
            onClick={() => onNavigate(kpi.tab)}
            className="editorial-card editorial-card-interactive rounded-2xl p-4 sm:p-5 text-left cursor-pointer"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--ink-muted)]">{kpi.label}</span>
              <span className={`w-8 h-8 rounded-xl flex items-center justify-center ${kpi.bg} ${kpi.accent}`}>
                <kpi.icon className="w-4 h-4" />
              </span>
            </div>
            <div className="mt-2.5 flex items-baseline gap-1">
              <span className={`font-serif text-3xl sm:text-[2rem] font-semibold tracking-tight tabular-nums ${kpi.accent}`}>
                {kpi.value}
              </span>
              <span className="text-xs font-medium text-[var(--ink-muted)]">{kpi.unit}</span>
            </div>
            <p className="text-[11px] sm:text-xs text-[var(--ink-subtle)] mt-1 truncate">{kpi.hint}</p>
          </motion.button>
        ))}
      </section>

      {/* Main Grid: Weekly Trend + Today Tasks + 3D Companion */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Weekly study chart */}
        <div className="lg:col-span-5 editorial-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-start justify-between gap-2 mb-4">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">近 7 天专注节奏</h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5">
                累计 <strong className="text-[var(--ink)] tabular-nums">{formatMinutes(weeklyTotal)}</strong> · 日均{' '}
                <strong className="text-[var(--ink)] tabular-nums">{Math.round(weeklyTotal / 7)}</strong> 分钟
              </p>
            </div>
            <span className="text-[11px] font-mono px-2 py-1 rounded-lg bg-[var(--bg-soft)] text-[var(--ink-muted)]">
              LIVE
            </span>
          </div>
          <div className="flex-1 min-h-[220px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={weeklyData} margin={{ top: 8, right: 4, left: -24, bottom: 0 }}>
                <XAxis
                  dataKey="label"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 12, fill: 'var(--ink-muted)' }}
                />
                <YAxis
                  axisLine={false}
                  tickLine={false}
                  tick={{ fontSize: 11, fill: 'var(--ink-subtle)' }}
                />
                <Tooltip
                  cursor={{ fill: 'rgba(138, 130, 118, 0.08)' }}
                  contentStyle={{
                    background: 'var(--surface)',
                    border: '1px solid var(--border)',
                    borderRadius: '12px',
                    fontSize: '12px',
                    color: 'var(--ink)',
                  }}
                  formatter={(value: number) => [`${value} 分钟`, '专注时长']}
                  labelFormatter={(_label, payload) => {
                    const row = payload?.[0]?.payload as { date?: string; label?: string } | undefined;
                    return row ? `${row.date} (${row.label})` : '';
                  }}
                />
                <Bar dataKey="minutes" radius={[8, 8, 4, 4]} maxBarSize={36}>
                  {weeklyData.map((entry, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={entry.isToday ? 'var(--pine)' : 'var(--border-strong)'}
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Today sprint checklist */}
        <div className="lg:col-span-4 editorial-card rounded-2xl p-5 flex flex-col">
          <div className="flex items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">今日冲刺清单</h2>
              <p className="text-xs text-[var(--ink-muted)] mt-0.5 tabular-nums">
                已完成 {todayTasks.filter((t) => t.done).length} / {todayTasks.length} 项
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('planner')}
              className="text-xs font-medium text-[var(--pine)] hover:underline cursor-pointer"
            >
              全部计划
            </button>
          </div>

          <div className="space-y-2 flex-1 overflow-y-auto max-h-[225px] pr-1">
            {todayTasks.length === 0 ? (
              <p className="text-sm text-[var(--ink-subtle)] py-8 text-center">今天还没有待办，在下方快速添加一条吧。</p>
            ) : (
              todayTasks.map((task) => {
                const course = state.courses.find((c) => c.id === task.courseId);
                const pal = course ? COURSE_PALETTE[course.color] : COURSE_PALETTE.pine;
                return (
                  <button
                    key={task.id}
                    type="button"
                    onClick={() => onToggleTask(task.id)}
                    className={`w-full flex items-start gap-2.5 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                      task.done
                        ? 'bg-[var(--bg)]/60 border-[var(--border)] opacity-65'
                        : 'bg-[var(--surface-elevated)] border-[var(--border)] hover:border-[var(--border-strong)]'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4.5 h-4.5 rounded-md border flex items-center justify-center shrink-0 transition-colors ${
                        task.done
                          ? 'bg-[var(--pine)] border-[var(--pine)] text-[var(--pine-fg)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    >
                      {task.done && <Check className="w-3 h-3" />}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className={`text-xs sm:text-[13px] leading-snug ${task.done ? 'line-through text-[var(--ink-subtle)]' : 'text-[var(--ink)]'}`}>
                        {task.title}
                      </div>
                      <div className="flex items-center gap-2 mt-1">
                        {course && (
                          <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${pal.softBg} ${pal.text}`}>
                            {course.shortName}
                          </span>
                        )}
                        <span className="text-[10px] text-[var(--ink-subtle)] tabular-nums">{task.minutes}m</span>
                        {task.priority === 'high' && !task.done && (
                          <span className="text-[10px] font-medium text-[var(--amber)]">高优先</span>
                        )}
                      </div>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <form onSubmit={handleQuickAdd} className="mt-3 pt-3 border-t border-[var(--border)] flex gap-2">
            <select
              value={newTaskCourse}
              onChange={(e) => setNewTaskCourse(e.target.value)}
              aria-label="选择课程"
              className="px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)] max-w-[82px]"
            >
              {state.courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder="新增今日任务..."
              value={newTaskTitle}
              onChange={(e) => setNewTaskTitle(e.target.value)}
              className="flex-1 min-w-0 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
            />
            <button
              type="submit"
              className="p-2 rounded-lg bg-[var(--pine)] text-[var(--pine-fg)] hover:opacity-90 cursor-pointer shrink-0"
              aria-label="添加任务"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>

        {/* 3D Desk Companion */}
        <div className="lg:col-span-3">
          <DeskCompanionCard
            customGlbName={state.settings.customGlbName}
            onSelectGlbName={onSelectGlbName}
          />
        </div>
      </section>

      {/* Course Cards Grid */}
      <section className="space-y-3.5">
        <div className="flex items-end justify-between gap-2">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[var(--ink)]">期末学科作战图</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">按考试时间排序 · 点击进入章节考纲与复习笔记</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('courses')}
            className="text-xs font-medium text-[var(--pine)] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            管理课程
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {sortedByExam.map((course, idx) => {
            const mastery = getCourseMastery(course);
            const days = daysUntil(course.examDate);
            const pal = COURSE_PALETTE[course.color];
            const masteredCount = course.chapters.filter((ch) => ch.mastery === 'mastered').length;
            const dueCount = state.flashcards.filter((f) => f.courseId === course.id && isCardDue(f)).length;
            return (
              <motion.button
                key={course.id}
                type="button"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.25, delay: idx * 0.04 }}
                onClick={() => onOpenCourse(course.id)}
                className="editorial-card editorial-card-interactive rounded-2xl p-5 text-left flex flex-col justify-between cursor-pointer group relative overflow-hidden"
              >
                <div className={`absolute top-0 inset-x-0 h-[3px] ${pal.bar} opacity-75`} />
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className={`w-2.5 h-2.5 rounded-full ${pal.dot} shrink-0`} />
                        <span className="text-[11px] font-mono text-[var(--ink-subtle)]">{course.code} · {course.credits} 学分</span>
                      </div>
                      <h3 className="font-serif text-lg font-semibold text-[var(--ink)] mt-1.5 group-hover:text-[var(--pine)] transition-colors truncate">
                        {course.name}
                      </h3>
                    </div>
                    <div className={`px-2.5 py-1 rounded-xl text-right shrink-0 border ${pal.softBg} ${pal.border}`}>
                      <div className={`text-sm font-serif font-semibold tabular-nums leading-none ${pal.text}`}>
                        {days >= 0 ? `${days}天` : '已考'}
                      </div>
                      <div className="text-[10px] text-[var(--ink-muted)] mt-0.5">{formatShortDate(course.examDate)}</div>
                    </div>
                  </div>
                  <p className="text-xs text-[var(--ink-muted)] mt-2.5 line-clamp-2 leading-relaxed">
                    {course.overviewNote}
                  </p>
                </div>

                <div className="mt-4 pt-3.5 border-t border-[var(--border)] flex items-center gap-3.5">
                  <ProgressRing value={mastery} size={52} strokeWidth={5} color={pal.hex} />
                  <div className="min-w-0 flex-1 space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-[var(--ink)] font-medium">
                        已攻克 {masteredCount}/{course.chapters.length} 章
                      </span>
                      <span className="text-[11px] font-medium text-[var(--amber)] tabular-nums">
                        待卡 {dueCount}
                      </span>
                    </div>
                    <div className="text-[11px] text-[var(--ink-subtle)] truncate">
                      {course.location} · {course.examTime}
                    </div>
                    <div className="text-[11px] font-medium text-[var(--pine)] inline-flex items-center gap-0.5">
                      进入考纲与笔记 <ArrowRight className="w-3 h-3" />
                    </div>
                  </div>
                </div>
              </motion.button>
            );
          })}
        </div>
      </section>
    </div>
  );
}
