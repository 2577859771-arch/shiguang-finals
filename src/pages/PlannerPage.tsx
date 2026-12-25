import { useEffect, useMemo, useRef, useState } from 'react';
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Check,
  Plus,
  Trash2,
  Maximize2,
  Minimize2,
  Sparkles,
} from 'lucide-react';
import { Course, FocusSession, StudyTask } from '../types';
import { COURSE_PALETTE } from '../lib/colors';
import {
  addDaysISO,
  daysUntil,
  formatMinutes,
  formatShortDate,
  formatWeekday,
  todayISO,
} from '../lib/dates';
import { getCourseMastery, getPriorityScore } from '../lib/storage';
import { ambientEngine, AmbientPreset } from '../lib/audio';

interface PlannerPageProps {
  courses: Course[];
  tasks: StudyTask[];
  focusSessions: FocusSession[];
  onToggleTask: (id: string) => void;
  onAddTask: (
    courseId: string,
    title: string,
    minutes: number,
    priority: 'high' | 'medium' | 'low',
    date?: string,
  ) => void;
  onDeleteTask: (id: string) => void;
  onCompleteFocus: (courseId: string, minutes: number, modeLabel: string) => void;
}

const MODES = [
  { id: 'classic', label: '经典番茄', minutes: 25, breakMin: 5 },
  { id: 'deep', label: '深度心流', minutes: 50, breakMin: 10 },
  { id: 'mock', label: '模拟考试', minutes: 90, breakMin: 20 },
];

const SOUNDS: { id: AmbientPreset; label: string }[] = [
  { id: 'off', label: '静音' },
  { id: 'library', label: '图书馆' },
  { id: 'rain', label: '窗外微雨' },
  { id: 'hearth', label: '暖炉低吟' },
];

export function PlannerPage({
  courses,
  tasks,
  focusSessions,
  onToggleTask,
  onAddTask,
  onDeleteTask,
  onCompleteFocus,
}: PlannerPageProps) {
  const [modeId, setModeId] = useState('deep');
  const activeMode = MODES.find((m) => m.id === modeId) ?? MODES[1];
  const [secondsLeft, setSecondsLeft] = useState(activeMode.minutes * 60);
  const [running, setRunning] = useState(false);
  const [focusCourseId, setFocusCourseId] = useState(courses[0]?.id ?? 'calc');
  const [sound, setSound] = useState<AmbientPreset>(ambientEngine.getPreset());
  const [volume, setVolume] = useState(0.28);
  const [zenMode, setZenMode] = useState(false);

  const [selectedDate, setSelectedDate] = useState(todayISO());
  const [taskTitle, setTaskTitle] = useState('');
  const [taskCourse, setTaskCourse] = useState(courses[0]?.id ?? 'calc');
  const [taskMinutes, setTaskMinutes] = useState(40);
  const [taskPriority, setTaskPriority] = useState<'high' | 'medium' | 'low'>('high');

  const completedRef = useRef(false);

  useEffect(() => {
    if (!running) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          if (!completedRef.current) {
            completedRef.current = true;
            ambientEngine.playBell();
            onCompleteFocus(focusCourseId, activeMode.minutes, activeMode.label);
          }
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [running, activeMode, focusCourseId, onCompleteFocus]);

  const switchMode = (id: string) => {
    const m = MODES.find((x) => x.id === id) ?? MODES[0];
    setModeId(id);
    setRunning(false);
    completedRef.current = false;
    setSecondsLeft(m.minutes * 60);
  };

  const handleToggleRun = () => {
    if (secondsLeft === 0) {
      completedRef.current = false;
      setSecondsLeft(activeMode.minutes * 60);
    }
    setRunning((r) => !r);
  };

  const handleReset = () => {
    setRunning(false);
    completedRef.current = false;
    setSecondsLeft(activeMode.minutes * 60);
  };

  const handleSound = (preset: AmbientPreset) => {
    setSound(preset);
    ambientEngine.setVolume(volume);
    ambientEngine.play(preset);
  };

  const mm = String(Math.floor(secondsLeft / 60)).padStart(2, '0');
  const ss = String(secondsLeft % 60).padStart(2, '0');
  const totalSec = activeMode.minutes * 60;
  const pct = 1 - secondsLeft / Math.max(1, totalSec);
  const radius = 92;
  const circumference = 2 * Math.PI * radius;

  const calendarDays = useMemo(() => {
    return Array.from({ length: 7 }, (_, i) => {
      const d = addDaysISO(i);
      const dayExams = courses.filter((c) => c.examDate === d);
      const count = tasks.filter((t) => t.date === d).length;
      return { date: d, weekday: i === 0 ? '今天' : formatWeekday(d), label: formatShortDate(d), dayExams, count };
    });
  }, [courses, tasks]);

  const priorityRanked = useMemo(
    () => [...courses].sort((a, b) => getPriorityScore(b) - getPriorityScore(a)),
    [courses],
  );

  const visibleTasks = useMemo(
    () => tasks.filter((t) => t.date === selectedDate),
    [tasks, selectedDate],
  );

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;
    onAddTask(taskCourse, taskTitle.trim(), taskMinutes, taskPriority, selectedDate);
    setTaskTitle('');
  };

  return (
    <div className="space-y-5 pb-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-serif text-2xl sm:text-3xl font-semibold text-[var(--ink)]">
            复习计划与专注舱
          </h1>
          <p className="text-sm text-[var(--ink-muted)] mt-1">
            动态优先级统筹 + 离线 Web Audio 图书馆白噪音番茄钟，每次专注自动计入学习统计。
          </p>
        </div>
      </div>

      {/* Focus Sanctuary Hero Card */}
      <section
        className={`relative rounded-3xl overflow-hidden border border-[var(--border)] shadow-xl transition-all ${
          zenMode ? 'fixed inset-4 z-50 flex flex-col justify-center' : ''
        }`}
      >
        <img
          src="./assets/focus-sanctuary.jpg"
          alt="深夜雪景大学图书馆窗边的台灯与沙漏"
          className="absolute inset-0 w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-[#111715]/90 via-[#151D1A]/78 to-[#111715]/70" />

        <div className="relative z-10 p-6 sm:p-8 lg:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center text-[#F2EDE4]">
          {/* Timer Ring */}
          <div className="lg:col-span-5 flex flex-col items-center">
            <div className="relative w-56 h-56 flex items-center justify-center">
              <svg className="w-full h-full -rotate-90" viewBox="0 0 216 216">
                <circle
                  cx="108"
                  cy="108"
                  r={radius}
                  fill="none"
                  stroke="rgba(242,237,228,0.16)"
                  strokeWidth="8"
                />
                <circle
                  cx="108"
                  cy="108"
                  r={radius}
                  fill="none"
                  stroke="#E0915B"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={circumference * (1 - pct)}
                  className="transition-all duration-700"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[11px] uppercase tracking-[0.2em] text-[#D8CFC0]/80">
                  {activeMode.label}
                </span>
                <span className="font-mono text-5xl font-semibold tracking-tight tabular-nums mt-1 text-white">
                  {mm}:{ss}
                </span>
                <span className="text-xs text-[#67B49B] mt-1.5">
                  {courses.find((c) => c.id === focusCourseId)?.shortName ?? '自由专注'}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3 mt-4">
              <button
                type="button"
                onClick={handleToggleRun}
                className="inline-flex items-center gap-2 px-7 py-2.5 rounded-full bg-[#E0915B] text-[#17120E] font-semibold text-sm hover:opacity-92 transition-opacity cursor-pointer"
              >
                {running ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
                {running ? '暂停' : secondsLeft === 0 ? '再来一轮' : '开始专注'}
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#F2EDE4] cursor-pointer"
                aria-label="重置计时"
              >
                <RotateCcw className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setZenMode((z) => !z)}
                className="p-2.5 rounded-full bg-white/10 hover:bg-white/20 text-[#F2EDE4] cursor-pointer"
                title={zenMode ? '退出沉浸' : '沉浸全屏'}
                aria-label="切换沉浸模式"
              >
                {zenMode ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Controls */}
          <div className="lg:col-span-7 space-y-5">
            <div>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-full bg-white/10 text-[#F2EDE4]/90">
                <Sparkles className="w-3 h-3 text-[#E0915B]" />
                深夜自习专注舱 · 离线音频合成
              </span>
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold mt-3 text-white">
                屏蔽喧嚣，把时间留给最重要的那一章
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <div className="text-xs text-[#D8CFC0]/75 mb-2">专注时长模式</div>
                <div className="flex flex-wrap gap-1.5">
                  {MODES.map((m) => (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => switchMode(m.id)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-medium border cursor-pointer transition-colors ${
                        modeId === m.id
                          ? 'bg-[#67B49B] text-[#0D1E18] border-[#67B49B]'
                          : 'bg-white/8 text-[#F2EDE4]/90 border-white/15 hover:bg-white/15'
                      }`}
                    >
                      {m.label} · {m.minutes}m
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <div className="text-xs text-[#D8CFC0]/75 mb-2">计入课程</div>
                <select
                  value={focusCourseId}
                  onChange={(e) => setFocusCourseId(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white/10 border border-white/20 text-xs text-white"
                >
                  {courses.map((c) => (
                    <option key={c.id} value={c.id} className="text-black">
                      {c.name}（已投入 {formatMinutes(c.studiedMinutes)}）
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs text-[#D8CFC0]/80">
                <span className="inline-flex items-center gap-1.5">
                  {sound === 'off' ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5 text-[#E0915B]" />}
                  环境白噪音（Web Audio 实时生成）
                </span>
                <input
                  type="range"
                  min={0}
                  max={0.7}
                  step={0.02}
                  value={volume}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setVolume(v);
                    ambientEngine.setVolume(v);
                  }}
                  className="w-28 accent-[#E0915B] cursor-pointer"
                  aria-label="音量"
                />
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SOUNDS.map((s) => (
                  <button
                    key={s.id}
                    type="button"
                    onClick={() => handleSound(s.id)}
                    className={`px-3 py-1.5 rounded-xl text-xs border cursor-pointer ${
                      sound === s.id
                        ? 'bg-[#E0915B]/25 border-[#E0915B] text-[#FAD1B1]'
                        : 'bg-white/8 border-white/15 text-[#F2EDE4]/85 hover:bg-white/15'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-white/12 text-xs text-[#D8CFC0]/80">
              <span>
                累计完成 <strong className="text-white tabular-nums">{focusSessions.length}</strong> 次专注
              </span>
              <button
                type="button"
                onClick={() => {
                  ambientEngine.playBell();
                  onCompleteFocus(focusCourseId, activeMode.minutes, `${activeMode.label}（手动记）`);
                }}
                className="text-[#E0915B] hover:underline cursor-pointer"
              >
                + 手动补录一轮 {activeMode.minutes}m
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bottom Grid: Smart Priority + Daily Calendar & Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Priority Advisor */}
        <div className="lg:col-span-5 editorial-card rounded-2xl p-5 space-y-4">
          <div>
            <h2 className="font-serif text-lg font-semibold text-[var(--ink)]">冲刺优先级算法建议</h2>
            <p className="text-xs text-[var(--ink-muted)] mt-0.5">
              权重 = 学分 × (100 - 当前掌握度) ÷ 距考试天数
            </p>
          </div>

          <div className="space-y-3">
            {priorityRanked.map((c, idx) => {
              const score = getPriorityScore(c);
              const mastery = getCourseMastery(c);
              const d = Math.max(0, daysUntil(c.examDate));
              const pal = COURSE_PALETTE[c.color];
              const maxScore = Math.max(1, getPriorityScore(priorityRanked[0]));
              return (
                <div key={c.id} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-5 h-5 rounded-md bg-[var(--bg-soft)] font-mono text-[11px] font-semibold flex items-center justify-center text-[var(--ink)] shrink-0">
                        {idx + 1}
                      </span>
                      <span className="font-medium text-[var(--ink)] truncate">{c.name}</span>
                    </div>
                    <span className="text-[11px] text-[var(--ink-subtle)] shrink-0 tabular-nums">
                      剩{d}天 · {mastery}% · 权重 {score}
                    </span>
                  </div>
                  <div className="h-2 rounded-full bg-[var(--bg-soft)] overflow-hidden">
                    <div
                      className={`h-full rounded-full ${pal.bar}`}
                      style={{ width: `${Math.max(10, Math.round((score / maxScore) * 100))}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 7-day strip & tasks */}
        <div className="lg:col-span-7 editorial-card rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-7 gap-1.5">
            {calendarDays.map((day) => {
              const active = selectedDate === day.date;
              return (
                <button
                  key={day.date}
                  type="button"
                  onClick={() => setSelectedDate(day.date)}
                  className={`p-2 rounded-xl border text-center transition-all cursor-pointer ${
                    active
                      ? 'bg-[var(--pine)] text-[var(--pine-fg)] border-[var(--pine)]'
                      : 'border-[var(--border)] bg-[var(--bg)]/50 text-[var(--ink)] hover:border-[var(--border-strong)]'
                  }`}
                >
                  <div className="text-[10px] opacity-80">{day.weekday}</div>
                  <div className="text-xs font-semibold tabular-nums mt-0.5">{day.date.slice(8)}</div>
                  <div className="flex justify-center gap-0.5 mt-1 h-1.5">
                    {day.dayExams.length > 0 && <span className="w-1.5 h-1.5 rounded-full bg-[var(--amber)]" />}
                    {day.count > 0 && (
                      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-white/80' : 'bg-[var(--pine)]'}`} />
                    )}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="space-y-2 min-h-[150px]">
            {visibleTasks.length === 0 ? (
              <div className="text-center py-8 text-xs text-[var(--ink-subtle)]">
                {formatShortDate(selectedDate)} 暂无计划任务，在下方添加一条冲刺安排。
              </div>
            ) : (
              visibleTasks.map((t) => {
                const c = courses.find((x) => x.id === t.courseId);
                const pal = c ? COURSE_PALETTE[c.color] : COURSE_PALETTE.pine;
                return (
                  <div
                    key={t.id}
                    className={`flex items-center gap-3 p-3 rounded-xl border transition-all ${
                      t.done ? 'bg-[var(--bg)]/60 border-[var(--border)] opacity-65' : 'bg-[var(--surface-elevated)] border-[var(--border)]'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => onToggleTask(t.id)}
                      className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 cursor-pointer ${
                        t.done
                          ? 'bg-[var(--pine)] border-[var(--pine)] text-[var(--pine-fg)]'
                          : 'border-[var(--border-strong)]'
                      }`}
                    >
                      {t.done && <Check className="w-3 h-3" />}
                    </button>
                    <div className="min-w-0 flex-1">
                      <div className={`text-sm ${t.done ? 'line-through text-[var(--ink-subtle)]' : 'text-[var(--ink)]'}`}>
                        {t.title}
                      </div>
                      <div className="flex items-center gap-2 mt-0.5 text-[11px] text-[var(--ink-subtle)]">
                        {c && <span className={`px-1.5 py-0.5 rounded font-medium ${pal.softBg} ${pal.text}`}>{c.shortName}</span>}
                        <span className="tabular-nums">{t.minutes} 分钟</span>
                        {t.priority === 'high' && <span className="text-[var(--amber)] font-medium">高优先</span>}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(t.id)}
                      className="p-1.5 rounded-lg text-[var(--ink-subtle)] hover:text-[#B4423B] cursor-pointer"
                      aria-label="删除任务"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                );
              })
            )}
          </div>

          <form onSubmit={handleAdd} className="pt-3 border-t border-[var(--border)] flex flex-wrap gap-2">
            <select
              value={taskCourse}
              onChange={(e) => setTaskCourse(e.target.value)}
              className="px-2.5 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
            >
              {courses.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.shortName}
                </option>
              ))}
            </select>
            <input
              type="text"
              placeholder={`添加到 ${formatShortDate(selectedDate)}...`}
              value={taskTitle}
              onChange={(e) => setTaskTitle(e.target.value)}
              className="flex-1 min-w-[160px] px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
            />
            <input
              type="number"
              min={10}
              max={240}
              step={5}
              value={taskMinutes}
              onChange={(e) => setTaskMinutes(Number(e.target.value) || 30)}
              className="w-16 px-2 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)] tabular-nums"
              title="预计分钟数"
            />
            <select
              value={taskPriority}
              onChange={(e) => setTaskPriority(e.target.value as 'high' | 'medium' | 'low')}
              className="px-2 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-xs text-[var(--ink)]"
            >
              <option value="high">高</option>
              <option value="medium">中</option>
              <option value="low">低</option>
            </select>
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-[var(--pine)] text-[var(--pine-fg)] text-xs font-medium cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              添加
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
