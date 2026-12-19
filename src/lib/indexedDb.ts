import type { LessonPackage, ReaderPreferences, StoredDraftRecord, StudentProgress } from '../types/lesson';

const DB_NAME = 'zero-signal-lesson-db';
const DB_VERSION = 1;
const DRAFTS_STORE = 'drafts';
const PROGRESS_STORE = 'progress';
const PREFS_KEY = 'zero-signal-reader-prefs';

// Graceful in-memory fallback when IndexedDB is unavailable (e.g., restricted file:// origins)
const memoryDrafts = new Map<string, StoredDraftRecord>();
const memoryProgress = new Map<string, StudentProgress>();

let dbPromise: Promise<IDBDatabase | null> | null = null;

function openDatabase(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || !('indexedDB' in window)) {
    return Promise.resolve(null);
  }
  if (dbPromise) return dbPromise;

  dbPromise = new Promise((resolve) => {
    try {
      const request = window.indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains(DRAFTS_STORE)) {
          db.createObjectStore(DRAFTS_STORE, { keyPath: 'lessonId' });
        }
        if (!db.objectStoreNames.contains(PROGRESS_STORE)) {
          db.createObjectStore(PROGRESS_STORE, { keyPath: 'lessonId' });
        }
      };

      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
      request.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });

  return dbPromise;
}

export async function isIndexedDbAvailable(): Promise<boolean> {
  const db = await openDatabase();
  return db !== null;
}

export async function saveDraft(lesson: LessonPackage): Promise<StoredDraftRecord> {
  const record: StoredDraftRecord = {
    lessonId: lesson.lessonId,
    lesson,
    updatedAt: new Date().toISOString(),
  };

  memoryDrafts.set(record.lessonId, record);

  const db = await openDatabase();
  if (!db) return record;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFTS_STORE, 'readwrite');
      tx.objectStore(DRAFTS_STORE).put(record);
      tx.oncomplete = () => resolve(record);
      tx.onerror = () => resolve(record);
    } catch {
      resolve(record);
    }
  });
}

export async function listDrafts(): Promise<StoredDraftRecord[]> {
  const db = await openDatabase();
  if (!db) {
    return Array.from(memoryDrafts.values()).sort((a, b) =>
      b.updatedAt.localeCompare(a.updatedAt)
    );
  }

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFTS_STORE, 'readonly');
      const request = tx.objectStore(DRAFTS_STORE).getAll();
      request.onsuccess = () => {
        const items = (request.result as StoredDraftRecord[]) || [];
        items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
        resolve(items);
      };
      request.onerror = () => resolve(Array.from(memoryDrafts.values()));
    } catch {
      resolve(Array.from(memoryDrafts.values()));
    }
  });
}

export async function deleteDraft(lessonId: string): Promise<void> {
  memoryDrafts.delete(lessonId);
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(DRAFTS_STORE, 'readwrite');
      tx.objectStore(DRAFTS_STORE).delete(lessonId);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function saveStudentProgress(progress: StudentProgress): Promise<void> {
  memoryProgress.set(progress.lessonId, progress);
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PROGRESS_STORE, 'readwrite');
      tx.objectStore(PROGRESS_STORE).put(progress);
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export async function getStudentProgress(lessonId: string): Promise<StudentProgress | null> {
  const db = await openDatabase();
  if (!db) return memoryProgress.get(lessonId) || null;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PROGRESS_STORE, 'readonly');
      const req = tx.objectStore(PROGRESS_STORE).get(lessonId);
      req.onsuccess = () => resolve((req.result as StudentProgress) || null);
      req.onerror = () => resolve(memoryProgress.get(lessonId) || null);
    } catch {
      resolve(memoryProgress.get(lessonId) || null);
    }
  });
}

export async function clearAllProgress(): Promise<void> {
  memoryProgress.clear();
  const db = await openDatabase();
  if (!db) return;

  return new Promise((resolve) => {
    try {
      const tx = db.transaction(PROGRESS_STORE, 'readwrite');
      tx.objectStore(PROGRESS_STORE).clear();
      tx.oncomplete = () => resolve();
      tx.onerror = () => resolve();
    } catch {
      resolve();
    }
  });
}

export const DEFAULT_READER_PREFS: ReaderPreferences = {
  theme: 'paper',
  fontSize: 'normal',
  spacing: 'relaxed',
  speechRate: 0.95,
};

export function loadReaderPrefs(): ReaderPreferences {
  try {
    const raw = window.localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_READER_PREFS;
    const parsed = JSON.parse(raw) as Partial<ReaderPreferences>;
    return {
      theme: parsed.theme === 'warm' || parsed.theme === 'contrast' ? parsed.theme : 'paper',
      fontSize: parsed.fontSize === 'large' || parsed.fontSize === 'xlarge' ? parsed.fontSize : 'normal',
      spacing: parsed.spacing === 'standard' ? 'standard' : 'relaxed',
      speechRate: typeof parsed.speechRate === 'number' ? Math.min(1.5, Math.max(0.6, parsed.speechRate)) : 0.95,
    };
  } catch {
    return DEFAULT_READER_PREFS;
  }
}

export function saveReaderPrefs(prefs: ReaderPreferences): void {
  try {
    window.localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // ignore storage errors
  }
}
