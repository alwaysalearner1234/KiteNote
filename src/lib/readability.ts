import type { LessonPackage } from '../types/lesson';

export interface ChunkReadability {
  chunkId: string;
  words: number;
  sentences: number;
  avgWordsPerSentence: number;
  hints: string[];
}

export interface LessonReadabilityReport {
  totalWords: number;
  avgWordsPerChunk: number;
  summaryWords: number;
  summaryOk: boolean;
  quizCount: number;
  chunkReports: ChunkReadability[];
  issues: string[];
}

const DOUBLE_NEGATIVE_PATTERN =
  /\b(not\s+un\w+|no\s+\w+\s+without|never\s+not|cannot\s+not|hardly\s+never|doesn'?t\s+have\s+no)\b/i;

const NESTED_CLAUSE_PATTERN = /\b(although|whereas|nevertheless|notwithstanding|consequently)\b/i;

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function countSentences(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const parts = trimmed.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  return Math.max(1, parts.length);
}

export function analyzeChunkText(chunkId: string, body: string): ChunkReadability {
  const words = countWords(body);
  const sentences = countSentences(body);
  const avgWordsPerSentence = sentences > 0 ? Math.round((words / sentences) * 10) / 10 : 0;
  const hints: string[] = [];

  if (words > 90) {
    hints.push('Long chunk — consider splitting under 80 words for easier scanning.');
  }
  if (avgWordsPerSentence > 20) {
    hints.push('Long sentences — aim for 12–18 words per sentence.');
  }
  if (DOUBLE_NEGATIVE_PATTERN.test(body)) {
    hints.push('Possible double negative — rewrite as a direct positive statement.');
  }
  if (NESTED_CLAUSE_PATTERN.test(body)) {
    hints.push('Complex connector detected — consider two shorter sentences.');
  }

  return {
    chunkId,
    words,
    sentences,
    avgWordsPerSentence,
    hints,
  };
}

export function analyzeLessonReadability(lesson: LessonPackage): LessonReadabilityReport {
  const chunkReports = lesson.chunks.map((c) => analyzeChunkText(c.id, c.body));
  const totalChunkWords = chunkReports.reduce((sum, r) => sum + r.words, 0);
  const summaryWords = countWords(lesson.summary);
  const totalWords = totalChunkWords + summaryWords;
  const avgWordsPerChunk =
    lesson.chunks.length > 0 ? Math.round(totalChunkWords / lesson.chunks.length) : 0;

  const summaryOk = summaryWords > 0 && summaryWords <= 55;
  const issues: string[] = [];

  if (!lesson.title.trim()) issues.push('Add a clear lesson title.');
  if (summaryWords === 0) issues.push('Add a 1–2 sentence summary for quick orientation (COGA 4.4.8).');
  if (summaryWords > 55) issues.push('Shorten the summary to 1–2 sentences (under 55 words).');
  if (lesson.chunks.length === 0) issues.push('Add at least one reading chunk.');
  if (!lesson.attribution.trim()) issues.push('Add OER source or Creative Commons credit.');
  if (lesson.quiz.length < 5) {
    issues.push(`Quiz has ${lesson.quiz.length} question(s); 5 recommended for a full practice check.`);
  }

  const chunksWithHints = chunkReports.filter((r) => r.hints.length > 0).length;
  if (chunksWithHints > 0) {
    issues.push(`${chunksWithHints} reading chunk(s) have plain-language suggestions.`);
  }

  return {
    totalWords,
    avgWordsPerChunk,
    summaryWords,
    summaryOk,
    quizCount: lesson.quiz.length,
    chunkReports,
    issues,
  };
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  return `${(bytes / 1024).toFixed(1)} KB`;
}
