import { AppState, Course } from '../types';
import { MASTERY_META } from './colors';
import { daysUntil } from './dates';
import { createDefaultProviderConfigs, isStaticOnlyHost } from './aiProviders';

const STORAGE_KEY = 'shiguang-finals-state-v1';

export function loadAppState(fallback: AppState): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<AppState>;
    const defaults = createDefaultProviderConfigs();
    const mergedProviders = {
      ...defaults,
      ...(parsed.settings?.providerConfigs ?? {}),
    };
    // Migrate legacy single gemini key into providerConfigs.gemini seamlessly
    if (parsed.settings?.geminiApiKey && !mergedProviders.gemini.apiKey) {
      mergedProviders.gemini = {
        ...mergedProviders.gemini,
        apiKey: parsed.settings.geminiApiKey,
        model: parsed.settings.geminiModel || mergedProviders.gemini.model,
      };
    }

    // Migrate legacy default model IDs to latest flagship models cleanly
    const legacyMigrations: Array<[keyof typeof mergedProviders, string, string]> = [
      ['gemini', 'gemini-4-hydrogen', 'gemini-3.5-flash'],
      ['deepseek', 'deepseek-chat', 'deepseek-v4-pro'],
      ['glm', 'glm-4-flash', 'glm-5.4'],
      ['openai', 'gpt-4.1-mini', 'gpt-6.2-sol'],
      ['qwen', 'qwen-plus', 'qwen4-max'],
    ];
    for (const [pid, oldId, newId] of legacyMigrations) {
      if (mergedProviders[pid].model === oldId) {
        mergedProviders[pid] = { ...mergedProviders[pid], model: newId };
      }
    }
    if (mergedProviders.deepseek.baseUrl === 'https://api.deepseek.com/v1') {
      mergedProviders.deepseek = { ...mergedProviders.deepseek, baseUrl: 'https://api.deepseek.com' };
    }
    const migratedGeminiModel =
      parsed.settings?.geminiModel === 'gemini-4-hydrogen'
        ? 'gemini-3.5-flash'
        : parsed.settings?.geminiModel || mergedProviders.gemini.model;

    // Auto-disable Worker proxy on static-only hosts (GitHub Pages / localhost) to prevent HTTP 405
    const safeUseWorkerProxy = isStaticOnlyHost()
      ? false
      : Boolean(parsed.settings?.useWorkerProxy);

    return {
      ...fallback,
      ...parsed,
      savedResourceIds: Array.isArray(parsed.savedResourceIds)
        ? parsed.savedResourceIds
        : fallback.savedResourceIds,
      uploadedMaterials: Array.isArray(parsed.uploadedMaterials)
        ? parsed.uploadedMaterials
        : [],
      settings: {
        ...fallback.settings,
        ...(parsed.settings ?? {}),
        useWorkerProxy: safeUseWorkerProxy,
        geminiModel: migratedGeminiModel,
        activeProvider: parsed.settings?.activeProvider ?? fallback.settings.activeProvider,
        providerConfigs: mergedProviders,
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
  // Never export raw API keys to backup JSON files
  const cleanedProviders = { ...state.settings.providerConfigs };
  (Object.keys(cleanedProviders) as Array<keyof typeof cleanedProviders>).forEach((k) => {
    cleanedProviders[k] = { ...cleanedProviders[k], apiKey: '' };
  });

  const sanitized: AppState = {
    ...state,
    settings: {
      ...state.settings,
      geminiApiKey: '',
      providerConfigs: cleanedProviders,
    },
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
