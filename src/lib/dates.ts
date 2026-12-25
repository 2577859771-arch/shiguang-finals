export function todayISO(date = new Date()): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function addDaysISO(offsetDays: number, base = new Date()): string {
  const copy = new Date(base);
  copy.setDate(copy.getDate() + offsetDays);
  return todayISO(copy);
}

export function daysUntil(dateStr: string): number {
  const [y, m, d] = dateStr.split('-').map(Number);
  const target = new Date(y, (m || 1) - 1, d || 1);
  const now = new Date();
  const startToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.ceil((target.getTime() - startToday.getTime()) / (24 * 60 * 60 * 1000));
}

export function formatShortDate(dateStr: string): string {
  const [, m, d] = dateStr.split('-').map(Number);
  return `${m}月${d}日`;
}

export function formatWeekday(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, d || 1);
  const days = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
  return days[dt.getDay()];
}

export function formatMinutes(mins: number): string {
  if (mins < 60) return `${mins} 分钟`;
  const h = Math.floor(mins / 60);
  const r = mins % 60;
  return r === 0 ? `${h} 小时` : `${h} 小时 ${r} 分`;
}

export function isSameDay(ts: number, dateStr: string): boolean {
  return todayISO(new Date(ts)) === dateStr;
}

export function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 6) return '夜深了，注意护眼';
  if (h < 11) return '早安，开启高效晨读';
  if (h < 14) return '午安，小憩后继续冲刺';
  if (h < 18) return '下午好，保持心流节奏';
  if (h < 22) return '晚上好，查漏补缺黄金期';
  return '晚间自习，稳稳收尾';
}
