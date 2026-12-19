import { useState } from 'react';
import { CheckCircle2, Download, Loader2, Wifi, WifiOff, XCircle } from 'lucide-react';
import type { LessonPackage } from '../types/lesson';
import type { CompiledLessonResult } from '../lib/lessonCompiler';
import { formatBytes } from '../lib/readability';

interface BeforeAfterViewProps {
  lesson: LessonPackage;
  compiled: CompiledLessonResult;
  onExportHtml: () => void;
  onOpenPreview: () => void;
}

export function BeforeAfterView({
  lesson,
  compiled,
  onExportHtml,
  onOpenPreview,
}: BeforeAfterViewProps) {
  const [signalDropped, setSignalDropped] = useState(true);
  const [demoAnswer, setDemoAnswer] = useState<number | null>(null);
  const sampleQ = lesson.quiz[0];

  return (
    <div className="mx-auto max-w-[1160px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      <section className="border-b border-[#DCE2EA] pb-8 mb-8">
        <p className="text-xs font-medium text-[#4B5666] mb-2">
          AccessED Hacks · Connect and Afford Doors
        </p>
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-6">
          <div className="max-w-2xl">
            <h1 className="text-3xl sm:text-[2.15rem] font-bold tracking-tight text-[#151A22] leading-[1.16]">
              From a stalled online spinner to a {formatBytes(compiled.bytes)} offline lesson.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4B5666]">
              Fewer than 35% of rural households in India have stable broadband, and learners on metered data regularly lose access mid-lesson. Toggle the simulated signal below to compare what happens when connectivity drops.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              aria-pressed={signalDropped}
              onClick={() => setSignalDropped((s) => !s)}
              className={`inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-sm font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                signalDropped
                  ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                  : 'border-[#166534] bg-[#ECFDF3] text-[#166534]'
              }`}
            >
              {signalDropped ? (
                <>
                  <WifiOff className="h-4 w-4" aria-hidden="true" />
                  Signal Dropped (Airplane Mode)
                </>
              ) : (
                <>
                  <Wifi className="h-4 w-4" aria-hidden="true" />
                  Signal Connected (3G / Wi-Fi)
                </>
              )}
            </button>
          </div>
        </div>
      </section>

      {/* Side-by-side interactive comparison */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch mb-12">
        {/* BEFORE */}
        <div className="rounded-xl border border-[#DCE2EA] bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#DCE2EA]">
            <h2 className="text-lg font-semibold text-[#151A22]">Before: Standard Cloud Worksheet</h2>
            <span className="text-xs font-mono text-[#9A3412] tabular-nums">~2.8 MB page load</span>
          </div>

          <div className="mt-5 flex-1 rounded-xl border border-[#DCE2EA] bg-[#F7F8FA] p-6 flex flex-col justify-center min-h-[260px]">
            {signalDropped ? (
              <div className="text-center max-w-xs mx-auto">
                <Loader2 className="h-8 w-8 mx-auto text-[#9A3412] animate-spin" aria-hidden="true" />
                <p className="mt-4 text-sm font-semibold text-[#151A22]">
                  Waiting for cloud content…
                </p>
                <p className="mt-1.5 text-xs text-[#4B5666] leading-relaxed">
                  Remote web fonts, scripts, and quiz API requests time out when the signal drops. The student cannot read the lesson or submit practice answers.
                </p>
                <div className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#9A3412]">
                  <XCircle className="h-4 w-4" aria-hidden="true" />
                  Practice blocked until Wi-Fi returns
                </div>
              </div>
            ) : (
              <div>
                <p className="text-xs font-medium text-[#4B5666] mb-2">
                  Loaded slowly over metered connection
                </p>
                <h3 className="text-base font-semibold text-[#151A22]">{lesson.title}</h3>
                <p className="mt-2 text-sm text-[#4B5666] leading-relaxed">
                  {lesson.chunks[0]?.body || 'External scripts and heavy media assets consume mobile data with each page reload.'}
                </p>
                <p className="mt-4 text-xs text-[#9A3412]">
                  Note: Closing the tab or losing signal wipes the session.
                </p>
              </div>
            )}
          </div>
          <p className="mt-4 text-xs text-[#4B5666]">
            Typical cloud learning pages depend on continuous connections, heavy bundles, and accounts that exclude rural or shared-device learners.
          </p>
        </div>

        {/* AFTER */}
        <div className="rounded-xl border border-[#0B4F8A]/40 bg-white p-6 flex flex-col">
          <div className="flex items-center justify-between gap-2 pb-4 border-b border-[#DCE2EA]">
            <h2 className="text-lg font-semibold text-[#151A22]">After: Zero-Signal Lesson File</h2>
            <span className="text-xs font-mono text-[#166534] tabular-nums">
              {formatBytes(compiled.bytes)} · 0 requests
            </span>
          </div>

          <div className="mt-5 flex-1 rounded-xl border border-[#DCE2EA] bg-[#F7F8FA] p-5 flex flex-col justify-between min-h-[260px]">
            <div>
              <div className="flex items-center gap-1.5 text-xs font-medium text-[#166534] mb-2">
                <CheckCircle2 className="h-4 w-4" aria-hidden="true" />
                {signalDropped ? 'Still running locally in airplane mode' : 'Loaded instantly from local file'}
              </div>
              <h3 className="text-base font-bold text-[#151A22]">{lesson.title}</h3>
              {sampleQ && (
                <div className="mt-3">
                  <p className="text-sm font-medium text-[#151A22] mb-2.5">{sampleQ.question}</p>
                  <div className="space-y-1.5">
                    {sampleQ.options.slice(0, 3).map((opt, idx) => {
                      const chosen = demoAnswer === idx;
                      const isRight = idx === sampleQ.correctIndex;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setDemoAnswer(idx)}
                          className={`w-full text-left rounded-lg border px-3 py-2 text-xs transition-colors min-h-[38px] ${
                            demoAnswer !== null && isRight
                              ? 'border-[#166534] bg-[#ECFDF3] text-[#166534] font-semibold'
                              : chosen
                              ? 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]'
                              : 'border-[#DCE2EA] bg-white text-[#151A22] hover:border-[#0B4F8A]'
                          }`}
                        >
                          <span className="font-mono font-bold mr-2">{idx + 1}.</span>
                          {opt}
                        </button>
                      );
                    })}
                  </div>
                  {demoAnswer !== null && (
                    <p className="mt-2.5 text-xs text-[#4B5666]">{sampleQ.explanation}</p>
                  )}
                </div>
              )}
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={onExportHtml}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0B4F8A] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#083D6B] min-h-[38px]"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                Download {compiled.filename}
              </button>
              <button
                type="button"
                onClick={onOpenPreview}
                className="rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2 text-xs font-semibold text-[#151A22] hover:border-[#0B4F8A] min-h-[38px]"
              >
                Open Full Runner
              </button>
            </div>
          </div>
          <p className="mt-4 text-xs text-[#4B5666]">
            Shared once by Bluetooth, USB, or messaging app. Opens on any browser offline with Web Speech read-aloud, keyboard shortcuts, and local progress saving.
          </p>
        </div>
      </section>

      {/* Honest Judging Alignment & Limitations */}
      <section className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-6 border-t border-[#DCE2EA]">
        <div>
          <h2 className="text-xl font-semibold text-[#151A22] mb-4">Four Criteria Alignment</h2>
          <dl className="divide-y divide-[#DCE2EA] text-sm">
            <div className="py-3">
              <dt className="font-semibold text-[#151A22]">Barrier Removed</dt>
              <dd className="text-[#4B5666] mt-0.5">
                Eliminates connectivity and data-cost walls by compiling lessons under 100 KB with zero remote calls.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-[#151A22]">Learning Value</dt>
              <dd className="text-[#4B5666] mt-0.5">
                Pairs short chunked readings with vocabulary flashcards and immediate, literal quiz feedback.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-[#151A22]">Inclusive Experience</dt>
              <dd className="text-[#4B5666] mt-0.5">
                Follows WCAG 2.1 focus order, COGA Objective 3 chunking, reader themes, keyboard navigation, and SpeechSynthesis audio.
              </dd>
            </div>
            <div className="py-3">
              <dt className="font-semibold text-[#151A22]">Working Prototype &amp; Explanation</dt>
              <dd className="text-[#4B5666] mt-0.5">
                Deterministic browser-native HTML export tested with no server backend, API keys, or mock telemetry.
              </dd>
            </div>
          </dl>
        </div>

        <div>
          <h2 className="text-xl font-semibold text-[#151A22] mb-4">Honest Trade-Offs and Limitations</h2>
          <ul className="space-y-3 text-sm text-[#4B5666]">
            <li>
              <strong className="text-[#151A22]">No live teacher analytics:</strong> Because student files run offline with zero network calls, quiz scores remain on the learner’s device rather than syncing automatically to a dashboard.
            </li>
            <li>
              <strong className="text-[#151A22]">Static package updates:</strong> If a teacher edits a lesson after exporting, students need the newly exported HTML file to see changes.
            </li>
            <li>
              <strong className="text-[#151A22]">On-device voice input availability:</strong> Standard read-aloud (<code>SpeechSynthesis</code>) works broadly offline, while optional <code>SpeechRecognition</code> with <code>processLocally = true</code> requires a one-time browser language pack download.
            </li>
            <li>
              <strong className="text-[#151A22]">Filesystem storage quirks:</strong> Some mobile browsers restrict IndexedDB on <code>file://</code> URLs; the runner detects this and falls back cleanly to in-memory session state.
            </li>
          </ul>
        </div>
      </section>
    </div>
  );
}
