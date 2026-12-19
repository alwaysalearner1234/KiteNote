import { useRef, useState } from 'react';
import { CheckCircle2, Download, Trash2, Upload } from 'lucide-react';
import type { LessonPackage } from '../types/lesson';
import type { SwStatus } from '../lib/pwa';
import { clearAllProgress } from '../lib/indexedDb';

interface AccessibilityViewProps {
  lesson: LessonPackage;
  swStatus: SwStatus;
  idbAvailable: boolean;
  onExportJson: () => void;
  onImportJson: (lesson: LessonPackage) => void;
}

export function AccessibilityView({
  lesson,
  swStatus,
  idbAvailable,
  onExportJson,
  onImportJson,
}: AccessibilityViewProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState('');

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<LessonPackage>;
      if (!parsed.title || !Array.isArray(parsed.chunks) || !Array.isArray(parsed.quiz)) {
        setMessage('That file does not match the Zero-Signal lesson schema.');
        return;
      }
      onImportJson({
        schemaVersion: parsed.schemaVersion || '1.0',
        lessonId: parsed.lessonId || 'imported-lesson',
        title: parsed.title,
        subject: parsed.subject || 'Open Educational Resource',
        summary: parsed.summary || '',
        attribution: parsed.attribution || '',
        chunks: parsed.chunks,
        vocabulary: Array.isArray(parsed.vocabulary) ? parsed.vocabulary : [],
        quiz: parsed.quiz,
        createdAt: parsed.createdAt || new Date().toISOString(),
      });
      setMessage(`Loaded "${parsed.title}" into the builder.`);
    } catch {
      setMessage('Could not read JSON file. Please pick a valid lesson backup.');
    }
  };

  const handleClearProgress = async () => {
    await clearAllProgress();
    setMessage('Cleared all local student quiz scores stored in IndexedDB.');
  };

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-10">
      <section className="border-b border-[#DCE2EA] pb-7">
        <p className="text-xs font-medium text-[#4B5666] mb-2">
          W3C WCAG 2.1 · W3C COGA Objective 3 · Browser-Native Web APIs
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-[#151A22]">
          Accessibility, Offline Storage, and Data Schema
        </h1>
        <p className="mt-2.5 text-[15px] text-[#4B5666] max-w-2xl">
          Every exported file embeds semantic HTML, visible focus indicators, keyboard navigation, and adjustable reading styles so learners on older phones or assistive technology can study offline without friction.
        </p>
      </section>

      {/* Keyboard Shortcuts + WCAG/COGA Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#151A22] mb-4">Keyboard-First Controls</h2>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="border-b border-[#DCE2EA] text-xs text-[#4B5666]">
                <tr>
                  <th className="py-2 pr-4 font-semibold">Key</th>
                  <th className="py-2 font-semibold">Action in Student Runner</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE2EA]">
                <tr>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="kbd-cap">Tab</span> <span className="text-[#4B5666] text-xs">/</span>{' '}
                    <span className="kbd-cap">Shift+Tab</span>
                  </td>
                  <td className="py-3 text-[#4B5666]">Move sequentially through links, buttons, and options</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="kbd-cap">1</span> <span className="kbd-cap">2</span>{' '}
                    <span className="kbd-cap">3</span> <span className="kbd-cap">4</span>
                  </td>
                  <td className="py-3 text-[#4B5666]">Select quiz answer option A, B, C, or D directly</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="kbd-cap">R</span>
                  </td>
                  <td className="py-3 text-[#4B5666]">Read or repeat the active section, summary, or question aloud</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="kbd-cap">Space</span>
                  </td>
                  <td className="py-3 text-[#4B5666]">Pause or resume active SpeechSynthesis audio playback</td>
                </tr>
                <tr>
                  <td className="py-3 pr-4 whitespace-nowrap">
                    <span className="kbd-cap">←</span> <span className="kbd-cap">→</span>{' '}
                    <span className="text-[#4B5666] text-xs">or</span> <span className="kbd-cap">P</span>{' '}
                    <span className="kbd-cap">N</span>
                  </td>
                  <td className="py-3 text-[#4B5666]">Move between reading chunks and quiz questions</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE2EA] bg-white p-6">
          <h2 className="text-lg font-semibold text-[#151A22] mb-4">WCAG 2.1 &amp; COGA Patterns Built In</h2>
          <ul className="space-y-3 text-sm text-[#4B5666]">
            {[
              ['Page Titled (WCAG 2.4.2)', 'Dynamic <title> updates with lesson name and active learning step.'],
              ['Focus Order & Indicators (WCAG 2.4.3)', 'Logical DOM order with crisp 3px :focus-visible outlines.'],
              ['Clear Labels (WCAG 2.4.4)', 'Action-oriented button labels like "Next Section" and "Listen Aloud".'],
              ['Short Chunks & Whitespace (COGA 3.3.2, 4.4.10)', 'One card at a time with narrow measure and generous spacing.'],
              ['Lesson Summary (COGA 4.4.8)', 'Brief 1–2 sentence overview card before detailed sections.'],
              ['No Timeouts or Data Loss (COGA 4.5.9)', 'Untimed quizzes with local IndexedDB progress persistence.'],
              ['Low-Ink Print Support (@media print)', 'Strips navigation chrome and dark fills for clean paper worksheets.'],
            ].map(([title, desc]) => (
              <li key={title} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#166534] shrink-0 mt-0.5" aria-hidden="true" />
                <span>
                  <strong className="text-[#151A22]">{title}:</strong> {desc}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Browser APIs & Local Data Management */}
      <section className="grid grid-cols-1 lg:grid-cols-[360px_minmax(0,1fr)] gap-8">
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 space-y-5">
          <h2 className="text-lg font-semibold text-[#151A22]">Offline Layer Status</h2>
          <div className="space-y-3 text-sm">
            <div>
              <p className="font-semibold text-[#151A22]">Service Worker (sw.js)</p>
              <p className="text-xs text-[#4B5666] mt-0.5">{swStatus.message}</p>
            </div>
            <div>
              <p className="font-semibold text-[#151A22]">IndexedDB Storage</p>
              <p className="text-xs text-[#4B5666] mt-0.5">
                {idbAvailable
                  ? 'Active on this origin for teacher drafts and student quiz scores.'
                  : 'Unavailable in this browser context; falling back to session memory.'}
              </p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#DCE2EA] space-y-2.5">
            <button
              type="button"
              onClick={onExportJson}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C5CEDA] bg-white px-4 py-2 text-sm font-semibold text-[#151A22] hover:border-[#0B4F8A] hover:text-[#0B4F8A] min-h-[42px]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Export Lesson JSON
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              className="sr-only"
              onChange={(e) => {
                handleImportFile(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C5CEDA] bg-white px-4 py-2 text-sm font-semibold text-[#151A22] hover:border-[#0B4F8A] hover:text-[#0B4F8A] min-h-[42px]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              Import Lesson JSON
            </button>

            <button
              type="button"
              onClick={handleClearProgress}
              className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#DCE2EA] bg-[#FFF7ED] px-4 py-2 text-xs font-semibold text-[#9A3412] hover:border-[#9A3412] min-h-[40px]"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Clear Saved Student Quiz Scores
            </button>

            {message && (
              <p className="text-xs text-[#166534] pt-1" role="status">
                {message}
              </p>
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 min-w-0">
          <div className="flex items-center justify-between gap-2 mb-3">
            <h2 className="text-lg font-semibold text-[#151A22]">Embedded Lesson JSON Schema (v{lesson.schemaVersion})</h2>
            <span className="text-xs font-mono text-[#4B5666]">{lesson.lessonId}</span>
          </div>
          <pre className="max-h-[340px] overflow-auto rounded-lg border border-[#DCE2EA] bg-[#F7F8FA] p-4 font-mono text-xs leading-relaxed text-[#151A22]">
            {JSON.stringify(lesson, null, 2)}
          </pre>
        </div>
      </section>

      {/* Transparent Credits & Data Safety */}
      <section className="rounded-xl border border-[#DCE2EA] bg-white p-6">
        <h2 className="text-lg font-semibold text-[#151A22]">Credits and Data Safety</h2>
        <p className="mt-2 text-sm text-[#4B5666] leading-relaxed max-w-3xl">
          Built around open browser standards documented by W3C WCAG 2.1, W3C COGA (<em>Making Content Usable for People with Cognitive and Learning Disabilities</em>), and MDN Web Docs (Service Workers, IndexedDB API, and Web Speech API). All pre-loaded sample lessons are strictly synthetic, permission-cleared open educational examples — no real student records, accounts, or grades are ever collected or uploaded.
        </p>
      </section>
    </div>
  );
}
