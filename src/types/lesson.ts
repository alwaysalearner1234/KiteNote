export interface LessonChunk {
  id: string;
  heading: string;
  body: string;
}

export interface VocabularyItem {
  id: string;
  term: string;
  definition: string;
}

export interface QuizQuestion {
  id: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface LessonPackage {
  schemaVersion: string;
  lessonId: string;
  title: string;
  subject: string;
  summary: string;
  attribution: string;
  chunks: LessonChunk[];
  vocabulary: VocabularyItem[];
  quiz: QuizQuestion[];
  createdAt: string;
}

export interface StudentProgress {
  lessonId: string;
  completedChunks: string[];
  reviewedTerms: string[];
  answers: Record<string, number>;
  bestScore: number;
  totalQuestions: number;
  lastUpdated: string;
}

export type ReaderTheme = 'paper' | 'warm' | 'contrast';
export type ReaderFontSize = 'normal' | 'large' | 'xlarge';
export type ReaderSpacing = 'standard' | 'relaxed';

export interface ReaderPreferences {
  theme: ReaderTheme;
  fontSize: ReaderFontSize;
  spacing: ReaderSpacing;
  speechRate: number;
}

export type AppView = 'builder' | 'preview' | 'story' | 'accessibility';

export interface StoredDraftRecord {
  lessonId: string;
  lesson: LessonPackage;
  updatedAt: string;
}
