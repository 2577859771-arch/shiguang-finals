import { AppState, Course } from '../types';
import { MASTERY_META } from './colors';
import { daysUntil } from './dates';

const STORAGE_KEY = 'shiguang-finals-state-v1';

export function loadAppState(fallback: AppState): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    return {
      ...fallback,
      ...parsed,
      savedResourceIds: Array.isArray(parsed.savedResourceIds)
        ? parsed.savedResourceIds
        : fallback.savedResourceIds,
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
      },
    };
  } catch {
    return fallback;
  }
}

export function saveAppState(state: AppState): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors gracefully
  }
}

export function getCourseMastery(course: Course): number {
  if (course.chapters.length === 0) return 0;
  const totalWeight = course.chapters.reduce((sum, ch) => sum + (ch.weight || 1), 0);
  const weighted = course.chapters.reduce(
    (sum, ch) => sum + (ch.weight || 1) * MASTERY_META[ch.mastery].score,
    0,
  );
  return Math.round(weighted / totalWeight);
}

export function getOverallMastery(courses: Course[]): number {
  if (courses.length === 0) return 0;
  const totalCredits = courses.reduce((sum, c) => sum + (c.credits || 1), 0);
  const weighted = courses.reduce(
    (sum, c) => sum + (c.credits || 1) * getCourseMastery(c),
    0,
  );
  return Math.round(weighted / totalCredits);
}

export function getPriorityScore(course: Course): number {
  const days = Math.max(1, daysUntil(course.examDate));
  const gap = Math.max(5, 100 - getCourseMastery(course));
  return Math.round((course.credits * gap) / days);
}

export function exportStateJson(state: AppState): void {
  // Never export raw Gemini API key to backup file for safety
  const sanitized: AppState = {
    ...state,
    settings: { ...state.settings, geminiApiKey: '' },
  };
  const blob = new Blob([JSON.stringify(sanitized, null, 2)], {
    type: 'application/json',
  });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `shiguang-finals-backup-${new Date().toISOString().slice(0, 10)}.json`;
  a.click();
  URL.revokeObjectURL(url);
}
