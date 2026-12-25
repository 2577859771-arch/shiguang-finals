export type NavTab =
  | 'overview'
  | 'courses'
  | 'flashcards'
  | 'quiz'
  | 'formulas'
  | 'planner'
  | 'resources'
  | 'tutor';

export type ChapterMastery = 'unstarted' | 'learning' | 'review' | 'mastered';

export type CourseColorKey = 'pine' | 'amber' | 'slate' | 'brass' | 'plum';

export type AiProviderId = 'gemini' | 'deepseek' | 'glm' | 'openai' | 'qwen' | 'custom';

export interface ProviderConfig {
  apiKey: string;
  model: string;
  baseUrl?: string;
}

export type MaterialKind = 'past-paper' | 'slides' | 'syllabus' | 'notes' | 'mistake-photo' | 'other';

export interface UploadedMaterialMeta {
  id: string;
  courseId: string;
  name: string;
  mimeType: string;
  sizeBytes: number;
  kind: MaterialKind;
  note: string;
  uploadedAt: number;
}

export interface Chapter {
  id: string;
  title: string;
  summary: string;
  weight: number; // exam percentage weight, e.g. 25
  estHours: number;
  mastery: ChapterMastery;
  keyPoints: string[];
  notes: string;
}

export interface Course {
  id: string;
  name: string;
  shortName: string;
  code: string;
  teacher: string;
  credits: number;
  examDate: string; // YYYY-MM-DD
  examTime: string; // e.g. 09:00 - 11:00
  location: string;
  targetScore: number;
  color: CourseColorKey;
  studiedMinutes: number;
  chapters: Chapter[];
  overviewNote: string;
}

export interface Flashcard {
  id: string;
  courseId: string;
  chapterTitle: string;
  front: string; // supports $...$ and $$...$$ KaTeX
  back: string;
  hint?: string;
  difficulty: 'core' | 'trap' | 'bonus';
  // SM-2 state
  repetitions: number;
  intervalDays: number;
  easeFactor: number;
  dueAt: number; // unix timestamp ms
  lastReviewedAt?: number;
}

export interface QuizQuestion {
  id: string;
  courseId: string;
  chapterTitle: string;
  type: 'choice' | 'short';
  prompt: string;
  options?: string[];
  answerIndex?: number; // for choice
  answerText: string; // canonical answer for short or explanation summary
  explanation: string;
  difficulty: '基础' | '进阶' | '压轴';
}

export type MistakeCause = '概念混淆' | '计算失误' | '审题不清' | '公式记错' | '思路卡壳';

export interface MistakeRecord {
  id: string;
  courseId: string;
  questionId?: string;
  prompt: string;
  myAnswer: string;
  correctAnswer: string;
  explanation: string;
  cause: MistakeCause;
  reflection: string;
  createdAt: number;
  resolved: boolean;
  reviewCount: number;
}

export interface FormulaItem {
  id: string;
  courseId: string;
  category: string;
  title: string;
  latex: string;
  condition?: string;
  mnemonic?: string;
  trap?: string;
  importance: 'high' | 'medium';
  pinned: boolean;
}

export interface StudyTask {
  id: string;
  courseId: string;
  title: string;
  date: string; // YYYY-MM-DD
  minutes: number;
  priority: 'high' | 'medium' | 'low';
  done: boolean;
}

export interface FocusSession {
  id: string;
  courseId: string;
  minutes: number;
  modeLabel: string;
  completedAt: number;
}

export interface TutorMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  source?: string; // e.g. 'gemini-live', 'deepseek-live', 'worker-proxy', 'local-index'
  createdAt: number;
}

export interface AppSettings {
  theme: 'light' | 'dark';
  studentName: string;
  school: string;
  major: string;
  grade: string;
  semesterLabel: string;
  dailyGoalMinutes: number;
  activeProvider: AiProviderId;
  providerConfigs: Record<AiProviderId, ProviderConfig>;
  // legacy compatibility fields (migrated cleanly into providerConfigs.gemini)
  geminiApiKey: string;
  geminiModel: string;
  useWorkerProxy: boolean;
  customGlbName?: string;
}

export interface AppState {
  courses: Course[];
  flashcards: Flashcard[];
  questions: QuizQuestion[];
  mistakes: MistakeRecord[];
  formulas: FormulaItem[];
  tasks: StudyTask[];
  focusSessions: FocusSession[];
  tutorMessages: TutorMessage[];
  savedResourceIds: string[];
  uploadedMaterials: UploadedMaterialMeta[];
  settings: AppSettings;
  streakDays: number;
  lastActiveDate: string;
}
