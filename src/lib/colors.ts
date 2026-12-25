import { CourseColorKey, ChapterMastery } from '../types';

export const COURSE_PALETTE: Record<
  CourseColorKey,
  {
    label: string;
    dot: string;
    bar: string;
    softBg: string;
    text: string;
    border: string;
    hex: string;
  }
> = {
  pine: {
    label: '松烟墨绿',
    dot: 'bg-[#1E4D40] dark:bg-[#67B49B]',
    bar: 'bg-[#1E4D40] dark:bg-[#67B49B]',
    softBg: 'bg-[#E7F0EB] dark:bg-[#1F332C]',
    text: 'text-[#1E4D40] dark:text-[#86CBB4]',
    border: 'border-[#C5D9CE] dark:border-[#2E4D41]',
    hex: '#1E4D40',
  },
  amber: {
    label: '赤陶暖橘',
    dot: 'bg-[#C26B3A] dark:bg-[#E2915C]',
    bar: 'bg-[#C26B3A] dark:bg-[#E2915C]',
    softBg: 'bg-[#F8ECE4] dark:bg-[#36251B]',
    text: 'text-[#A55225] dark:text-[#EAA576]',
    border: 'border-[#E6CABB] dark:border-[#513728]',
    hex: '#C26B3A',
  },
  slate: {
    label: '青石黛蓝',
    dot: 'bg-[#3D5A73] dark:bg-[#7BA5C7]',
    bar: 'bg-[#3D5A73] dark:bg-[#7BA5C7]',
    softBg: 'bg-[#E7EEF4] dark:bg-[#1F2C36]',
    text: 'text-[#314A60] dark:text-[#98BCD9]',
    border: 'border-[#C2D2E0] dark:border-[#2E4152]',
    hex: '#3D5A73',
  },
  brass: {
    label: '古铜鎏金',
    dot: 'bg-[#B0883B] dark:bg-[#D5B265]',
    bar: 'bg-[#B0883B] dark:bg-[#D5B265]',
    softBg: 'bg-[#F5EFE0] dark:bg-[#332C1D]',
    text: 'text-[#8B6823] dark:text-[#E1C47E]',
    border: 'border-[#E1D2AE] dark:border-[#4D412A]',
    hex: '#B0883B',
  },
  plum: {
    label: '绛紫烟霞',
    dot: 'bg-[#6D4C5B] dark:bg-[#BA93A5]',
    bar: 'bg-[#6D4C5B] dark:bg-[#BA93A5]',
    softBg: 'bg-[#F1EAED] dark:bg-[#2F2329]',
    text: 'text-[#5A3B49] dark:text-[#CEACBC]',
    border: 'border-[#D9C7CF] dark:border-[#493640]',
    hex: '#6D4C5B',
  },
};

export const MASTERY_META: Record<
  ChapterMastery,
  { label: string; score: number; badgeClass: string }
> = {
  unstarted: {
    label: '未开始',
    score: 0,
    badgeClass: 'bg-[var(--bg-soft)] text-[var(--ink-muted)] border-[var(--border)]',
  },
  learning: {
    label: '初学',
    score: 35,
    badgeClass: 'bg-[#E7EEF4] text-[#314A60] border-[#C2D2E0] dark:bg-[#1F2C36] dark:text-[#98BCD9] dark:border-[#2E4152]',
  },
  review: {
    label: '待巩固',
    score: 70,
    badgeClass: 'bg-[#F8ECE4] text-[#A55225] border-[#E6CABB] dark:bg-[#36251B] dark:text-[#EAA576] dark:border-[#513728]',
  },
  mastered: {
    label: '已掌握',
    score: 100,
    badgeClass: 'bg-[#E7F0EB] text-[#1E4D40] border-[#C5D9CE] dark:bg-[#1F332C] dark:text-[#86CBB4] dark:border-[#2E4D41]',
  },
};

export const MASTERY_ORDER: ChapterMastery[] = ['unstarted', 'learning', 'review', 'mastered'];
