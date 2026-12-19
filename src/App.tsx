import { useEffect, useMemo, useRef, useState } from 'react';
import { Download, Menu, WifiOff, X } from 'lucide-react';
import type { AppView, LessonPackage, StoredDraftRecord } from './types/lesson';
import { SAMPLE_LESSONS, createBlankLesson, slugifyLessonId } from './data/sampleLessons';
import { compileLessonPackage, downloadCompiledLesson } from './lib/lessonCompiler';
import {
  deleteDraft,
  isIndexedDbAvailable,
  listDrafts,
  saveDraft,
} from './lib/indexedDb';
import { registerServiceWorker, useOnlineStatus, type SwStatus } from './lib/pwa';
import { formatBytes } from './lib/readability';
import { BuilderView } from './components/BuilderView';
import { StudentRunnerView } from './components/StudentRunnerView';
import { BeforeAfterView } from './components/BeforeAfterView';
import { AccessibilityView } from './components/AccessibilityView';

const NAV_ITEMS: { id: AppView; label: string }[] = [
  { id: 'builder', label: 'Builder' },
  { id: 'preview', label: 'Student Preview' },
  { id: 'story', label: 'Before & After' },
  { id: 'accessibility', label: 'Accessibility' },
];

export default function App() {
  const [view, setView] = useState<AppView>('builder');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [lesson, setLesson] = useState<LessonPackage>(SAMPLE_LESSONS[0]);
  const [drafts, setDrafts] = useState<StoredDraftRecord[]>([]);
  const [idbAvailable, setIdbAvailable] = useState(true);
  const [lastSavedLabel, setLastSavedLabel] = useState('Sample loaded');
  const [toast, setToast] = useState<string | null>(null);
  const [swStatus, setSwStatus] = useState<SwStatus>({
    supported: true,
    state: 'idle',
    message: 'Checking offline service worker…',
  });

  const isOnline = useOnlineStatus();
  const skipFirstAutosave = useRef(true);
  const toastTimerRef = useRef<number | null>(null);

  const showToast = (msg: string) => {
    setToast(msg);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 3200);
  };

  // Register Service Worker & hydrate IndexedDB drafts
  useEffect(() => {
    registerServiceWorker(setSwStatus);
    isIndexedDbAvailable().then(setIdbAvailable);
    listDrafts().then((saved) => {
      setDrafts(saved);
      if (saved.length > 0) {
        setLastSavedLabel(`${saved.length} local draft${saved.length === 1 ? '' : 's'} saved`);
      }
    });
  }, []);

  // Update <title> dynamically for WCAG 2.4.2
  useEffect(() => {
    const viewTitles: Record<AppView, string> = {
      builder: 'Lesson Builder',
      preview: `Preview: ${lesson.title}`,
      story: 'Before & After Comparison',
      accessibility: 'Accessibility & Schema',
    };
    document.title = `${viewTitles[view]} — Zero-Signal Lesson Packager`;
  }, [view, lesson.title]);

  // Debounced auto-save to IndexedDB so work survives refreshes or power cuts
  useEffect(() => {
    if (skipFirstAutosave.current) {
      skipFirstAutosave.current = false;
      return;
    }
    const timer = window.setTimeout(async () => {
      await saveDraft(lesson);
      const refreshed = await listDrafts();
      setDrafts(refreshed);
      const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      setLastSavedLabel(`Saved locally at ${time}`);
    }, 900);
    return () => window.clearTimeout(timer);
  }, [lesson]);

  // Live single-file HTML compilation
  const compiled = useMemo(() => compileLessonPackage(lesson), [lesson]);

  const handleSaveDraftNow = async () => {
    await saveDraft(lesson);
    const refreshed = await listDrafts();
    setDrafts(refreshed);
    const time = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    setLastSavedLabel(`Saved locally at ${time}`);
    showToast(`Saved "${lesson.title}" to IndexedDB.`);
  };

  const handleExportHtml = () => {
    downloadCompiledLesson(compiled);
    showToast(`Downloaded ${compiled.filename} (${formatBytes(compiled.bytes)}) — works offline.`);
  };

  const handleExportJson = () => {
    const json = JSON.stringify(lesson, null, 2);
    const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${slugifyLessonId(lesson.lessonId || lesson.title)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Downloaded JSON lesson backup.');
  };

  const handleLoadSample = (sample: LessonPackage) => {
    setLesson({ ...sample, createdAt: new Date().toISOString() });
    showToast(`Loaded sample: ${sample.title.split(':')[0]}`);
  };

  const handleNewBlank = () => {
    const blank = createBlankLesson();
    setLesson(blank);
    setView('builder');
    showToast('Created a new blank lesson draft.');
  };

  const handleLoadDraft = (record: StoredDraftRecord) => {
    setLesson(record.lesson);
    setView('builder');
    showToast(`Opened draft "${record.lesson.title}".`);
  };

  const handleDeleteDraft = async (lessonId: string) => {
    await deleteDraft(lessonId);
    const refreshed = await listDrafts();
    setDrafts(refreshed);
    showToast('Deleted saved draft.');
  };

  const navigate = (next: AppView) => {
    setView(next);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F7F8FA] text-[#151A22]">
      {/* Accessible skip link */}
      <a
        href="#app-main"
        className="sr-only focus:not-sr-only focus:fixed focus:left-3 focus:top-3 focus:z-50 focus:rounded-lg focus:bg-[#0B4F8A] focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white"
      >
        Skip to main content
      </a>

      {/* Strict 3-Zone Top Bar Contract */}
      <header className="no-print sticky top-0 z-40 border-b border-[#DCE2EA] bg-white/95 backdrop-blur-sm">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between gap-8 px-4 sm:px-6 lg:px-8">
          {/* Zone 1: Single-line brand wordmark */}
          <button
            type="button"
            onClick={() => navigate('builder')}
            className="font-display text-lg font-bold tracking-tight text-[#151A22] hover:text-[#0B4F8A] transition-colors whitespace-nowrap shrink-0"
          >
            Zero-Signal
          </button>

          {/* Zone 2: 4 single-line text nav links */}
          <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                    active
                      ? 'text-[#0B4F8A] font-semibold after:absolute after:bottom-[-18px] after:left-0 after:right-0 after:h-[2px] after:bg-[#0B4F8A]'
                      : 'text-[#4B5666] hover:text-[#151A22]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 primary action (+ mobile menu trigger on small screens) */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handleExportHtml}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F8A] px-4 py-2 text-xs sm:text-sm font-semibold text-white hover:bg-[#083D6B] transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export HTML
            </button>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
              className="md:hidden inline-flex items-center justify-center rounded-lg border border-[#DCE2EA] p-2 text-[#151A22] min-h-[40px] min-w-[40px]"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" aria-hidden="true" /> : <Menu className="h-4 w-4" aria-hidden="true" />}
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <nav
            className="md:hidden border-t border-[#DCE2EA] bg-white px-4 py-2 flex flex-col gap-1"
            aria-label="Mobile navigation"
          >
            {NAV_ITEMS.map((item) => {
              const active = view === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigate(item.id)}
                  className={`text-left rounded-lg px-3 py-2.5 text-sm font-medium min-h-[44px] ${
                    active ? 'bg-[#EAF2FA] text-[#0B4F8A] font-semibold' : 'text-[#151A22]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        )}
      </header>

      {/* Main Content */}
      <main id="app-main" className="flex-1">
        {view === 'builder' && (
          <BuilderView
            lesson={lesson}
            compiled={compiled}
            drafts={drafts}
            lastSavedLabel={lastSavedLabel}
            onChange={setLesson}
            onLoadSample={handleLoadSample}
            onNewBlank={handleNewBlank}
            onSaveDraft={handleSaveDraftNow}
            onLoadDraft={handleLoadDraft}
            onDeleteDraft={handleDeleteDraft}
            onExportHtml={handleExportHtml}
            onExportJson={handleExportJson}
            onOpenPreview={() => navigate('preview')}
          />
        )}

        {view === 'preview' && (
          <StudentRunnerView
            lesson={lesson}
            compiled={compiled}
            onExportHtml={handleExportHtml}
            onBackToBuilder={() => navigate('builder')}
          />
        )}

        {view === 'story' && (
          <BeforeAfterView
            lesson={lesson}
            compiled={compiled}
            onExportHtml={handleExportHtml}
            onOpenPreview={() => navigate('preview')}
          />
        )}

        {view === 'accessibility' && (
          <AccessibilityView
            lesson={lesson}
            swStatus={swStatus}
            idbAvailable={idbAvailable}
            onExportJson={handleExportJson}
            onImportJson={(imported) => {
              setLesson(imported);
              setView('builder');
              showToast(`Imported "${imported.title}".`);
            }}
          />
        )}
      </main>

      {/* Quiet Editorial Footer */}
      <footer className="no-print border-t border-[#DCE2EA] bg-white mt-12">
        <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 text-xs text-[#4B5666]">
          <p>Zero-Signal Lesson Packager · Open Educational Resources · Built for offline-first learning</p>
          <div className="flex flex-wrap items-center gap-4">
            <button type="button" onClick={() => navigate('story')} className="hover:text-[#0B4F8A]">
              Before &amp; After
            </button>
            <button type="button" onClick={() => navigate('accessibility')} className="hover:text-[#0B4F8A]">
              Accessibility &amp; Credits
            </button>
            <span className="font-mono tabular-nums">{formatBytes(compiled.bytes)} output</span>
          </div>
        </div>
      </footer>

      {/* Real offline connectivity banner (only shown when browser reports offline) */}
      {!isOnline && (
        <div
          role="status"
          className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg border border-[#9A3412] bg-[#FFF7ED] px-3.5 py-2 text-xs font-semibold text-[#9A3412] shadow-sm"
        >
          <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
          Offline mode — builder and exports continue running locally.
        </div>
      )}

      {/* Action feedback toast */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-4 right-4 z-50 rounded-lg bg-[#151A22] px-4 py-2.5 text-xs font-medium text-white shadow-md"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
