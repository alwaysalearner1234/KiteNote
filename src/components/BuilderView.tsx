import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  Download,
  Eye,
  FilePlus2,
  FolderOpen,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import type { LessonPackage, StoredDraftRecord } from '../types/lesson';
import { SAMPLE_LESSONS, createId } from '../data/sampleLessons';
import { BYTE_BUDGET, type CompiledLessonResult } from '../lib/lessonCompiler';
import { analyzeLessonReadability, formatBytes } from '../lib/readability';
import { PWAInstallButton } from './PWAInstallButton';

interface BuilderViewProps {
  lesson: LessonPackage;
  compiled: CompiledLessonResult;
  drafts: StoredDraftRecord[];
  lastSavedLabel: string;
  onChange: (next: LessonPackage) => void;
  onLoadSample: (sample: LessonPackage) => void;
  onNewBlank: () => void;
  onSaveDraft: () => void;
  onLoadDraft: (record: StoredDraftRecord) => void;
  onDeleteDraft: (lessonId: string) => void;
  onExportHtml: () => void;
  onExportJson: () => void;
  onOpenPreview: () => void;
}

export function BuilderView({
  lesson,
  compiled,
  drafts,
  lastSavedLabel,
  onChange,
  onLoadSample,
  onNewBlank,
  onSaveDraft,
  onLoadDraft,
  onDeleteDraft,
  onExportHtml,
  onExportJson,
  onOpenPreview,
}: BuilderViewProps) {
  const readability = analyzeLessonReadability(lesson);
  const pctBudget = Math.min(100, Math.round((compiled.bytes / BYTE_BUDGET) * 100));

  const updateChunk = (idx: number, field: 'heading' | 'body', value: string) => {
    const nextChunks = lesson.chunks.map((c, i) => (i === idx ? { ...c, [field]: value } : c));
    onChange({ ...lesson, chunks: nextChunks });
  };

  const moveChunk = (idx: number, dir: -1 | 1) => {
    const target = idx + dir;
    if (target < 0 || target >= lesson.chunks.length) return;
    const copy = [...lesson.chunks];
    const temp = copy[idx];
    copy[idx] = copy[target];
    copy[target] = temp;
    onChange({ ...lesson, chunks: copy });
  };

  const addChunk = () => {
    onChange({
      ...lesson,
      chunks: [
        ...lesson.chunks,
        { id: createId('chunk'), heading: '', body: '' },
      ],
    });
  };

  const removeChunk = (idx: number) => {
    onChange({
      ...lesson,
      chunks: lesson.chunks.filter((_, i) => i !== idx),
    });
  };

  const updateVocab = (idx: number, field: 'term' | 'definition', value: string) => {
    const next = lesson.vocabulary.map((v, i) => (i === idx ? { ...v, [field]: value } : v));
    onChange({ ...lesson, vocabulary: next });
  };

  const addVocab = () => {
    onChange({
      ...lesson,
      vocabulary: [...lesson.vocabulary, { id: createId('vocab'), term: '', definition: '' }],
    });
  };

  const removeVocab = (idx: number) => {
    onChange({
      ...lesson,
      vocabulary: lesson.vocabulary.filter((_, i) => i !== idx),
    });
  };

  const updateQuizField = (
    idx: number,
    patch: Partial<{
      question: string;
      options: [string, string, string, string];
      correctIndex: 0 | 1 | 2 | 3;
      explanation: string;
    }>
  ) => {
    const next = lesson.quiz.map((q, i) => (i === idx ? { ...q, ...patch } : q));
    onChange({ ...lesson, quiz: next });
  };

  const addQuizQuestion = () => {
    onChange({
      ...lesson,
      quiz: [
        ...lesson.quiz,
        {
          id: createId('quiz'),
          question: '',
          options: ['', '', '', ''],
          correctIndex: 0,
          explanation: '',
        },
      ],
    });
  };

  const removeQuizQuestion = (idx: number) => {
    onChange({
      ...lesson,
      quiz: lesson.quiz.filter((_, i) => i !== idx),
    });
  };

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
      {/* Compact Hero / Action Strip */}
      <section className="border-b border-[#DCE2EA] pb-8 mb-8">
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-6">
          <div className="max-w-2xl">
            <p className="text-xs font-medium text-[#4B5666] mb-2">
              Offline-first lesson compiler · Open Educational Resources · Under 100 KB output
            </p>
            <h1 className="text-3xl sm:text-[2.25rem] font-bold tracking-tight text-[#151A22] leading-[1.15]">
              Package one lesson that runs anywhere with zero signal.
            </h1>
            <p className="mt-3 text-[15px] leading-relaxed text-[#4B5666] max-w-xl">
              Author short reading chunks, key vocabulary, and a 5-question practice quiz. Export a single self-contained HTML file with audio read-aloud, keyboard shortcuts, and local progress saving.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <PWAInstallButton />
            <button
              type="button"
              onClick={onSaveDraft}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C5CEDA] bg-white px-4 py-2.5 text-sm font-semibold text-[#151A22] hover:border-[#0B4F8A] hover:text-[#0B4F8A] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <Save className="h-4 w-4" aria-hidden="true" />
              Save Draft
            </button>
            <button
              type="button"
              onClick={onNewBlank}
              className="inline-flex items-center gap-2 rounded-lg border border-[#C5CEDA] bg-white px-4 py-2.5 text-sm font-semibold text-[#151A22] hover:border-[#0B4F8A] hover:text-[#0B4F8A] transition-colors whitespace-nowrap shrink-0 min-h-[44px]"
            >
              <FilePlus2 className="h-4 w-4" aria-hidden="true" />
              Blank Lesson
            </button>
          </div>
        </div>

        {/* Sample loader bar */}
        <div className="mt-6 flex flex-wrap items-center gap-2 text-xs text-[#4B5666]">
          <span className="font-semibold text-[#151A22] mr-1">Load sample lesson:</span>
          {SAMPLE_LESSONS.map((sample) => {
            const active = lesson.lessonId === sample.lessonId;
            return (
              <button
                key={sample.lessonId}
                type="button"
                onClick={() => onLoadSample(sample)}
                className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 min-h-[34px] border ${
                  active
                    ? 'bg-[#EAF2FA] border-[#0B4F8A] text-[#0B4F8A]'
                    : 'bg-white border-[#DCE2EA] text-[#151A22] hover:border-[#0B4F8A]'
                }`}
              >
                {sample.title.split(':')[0]}
              </button>
            );
          })}
          <span className="ml-auto text-xs text-[#4B5666] tabular-nums">{lastSavedLabel}</span>
        </div>
      </section>

      {/* Main Two-Column Authoring Desk */}
      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_320px] gap-8 items-start">
        <div className="space-y-8 min-w-0">
          {/* 01. Metadata & OER Attribution */}
          <section className="rounded-xl border border-[#DCE2EA] bg-white p-6" aria-labelledby="sec-meta">
            <div className="flex flex-wrap items-baseline justify-between gap-2 pb-4 border-b border-[#DCE2EA]">
              <h2 id="sec-meta" className="text-xl font-semibold text-[#151A22]">
                01. Lesson Details and Attribution
              </h2>
              <span className="text-xs text-[#4B5666]">WCAG 2.4.2 · COGA 4.4.8</span>
            </div>

            <div className="mt-5 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="lesson-title" className="block text-sm font-semibold text-[#151A22] mb-1.5">
                  Lesson Title
                </label>
                <input
                  id="lesson-title"
                  type="text"
                  value={lesson.title}
                  onChange={(e) => onChange({ ...lesson, title: e.target.value })}
                  placeholder="For example: Photosynthesis Basics"
                  className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] text-[#151A22] focus:border-[#0B4F8A] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="lesson-subject" className="block text-sm font-semibold text-[#151A22] mb-1.5">
                  Subject and Grade
                </label>
                <input
                  id="lesson-subject"
                  type="text"
                  value={lesson.subject}
                  onChange={(e) => onChange({ ...lesson, subject: e.target.value })}
                  placeholder="Biology · Grades 7–9"
                  className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] text-[#151A22] focus:border-[#0B4F8A] min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="lesson-id" className="block text-sm font-semibold text-[#151A22] mb-1.5">
                  File Slug (for offline filename)
                </label>
                <input
                  id="lesson-id"
                  type="text"
                  value={lesson.lessonId}
                  onChange={(e) => onChange({ ...lesson, lessonId: e.target.value })}
                  placeholder="photosynthesis-basics"
                  className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 font-mono text-sm text-[#151A22] focus:border-[#0B4F8A] min-h-[44px]"
                />
              </div>

              <div className="sm:col-span-2">
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="lesson-summary" className="text-sm font-semibold text-[#151A22]">
                    Short Summary (1–2 sentences)
                  </label>
                  <span
                    className={`text-xs tabular-nums ${
                      readability.summaryOk ? 'text-[#166534]' : 'text-[#9A3412]'
                    }`}
                  >
                    {readability.summaryWords} / 55 words recommended
                  </span>
                </div>
                <textarea
                  id="lesson-summary"
                  rows={2}
                  value={lesson.summary}
                  onChange={(e) => onChange({ ...lesson, summary: e.target.value })}
                  placeholder="Give learners a brief overview in plain language before they start reading."
                  className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#151A22] focus:border-[#0B4F8A]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="lesson-attribution" className="block text-sm font-semibold text-[#151A22] mb-1.5">
                  Open License and Source Credit (OER 5R)
                </label>
                <input
                  id="lesson-attribution"
                  type="text"
                  value={lesson.attribution}
                  onChange={(e) => onChange({ ...lesson, attribution: e.target.value })}
                  placeholder="Source title, author, and license (e.g., CC BY 4.0)"
                  className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] text-[#151A22] focus:border-[#0B4F8A] min-h-[44px]"
                />
              </div>
            </div>
          </section>

          {/* 02. Chunked Lesson Editor */}
          <section className="rounded-xl border border-[#DCE2EA] bg-white p-6" aria-labelledby="sec-chunks">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE2EA]">
              <div>
                <h2 id="sec-chunks" className="text-xl font-semibold text-[#151A22]">
                  02. Reading Chunks
                </h2>
                <p className="text-xs text-[#4B5666] mt-0.5">
                  Use short sections with simple tense and direct words (under 80 words per chunk works best on phones).
                </p>
              </div>
              <button
                type="button"
                onClick={addChunk}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4F8A] bg-[#EAF2FA] px-3.5 py-2 text-xs font-semibold text-[#0B4F8A] hover:bg-[#0B4F8A] hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Section
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#DCE2EA]">
              {lesson.chunks.length === 0 && (
                <p className="py-6 text-sm text-[#4B5666]">
                  No reading chunks yet. Select Add Section to create your first short learning card.
                </p>
              )}
              {lesson.chunks.map((chunk, idx) => {
                const stat = readability.chunkReports[idx];
                const hasHints = stat && stat.hints.length > 0;
                return (
                  <div key={chunk.id} className="py-5 first:pt-0 last:pb-0">
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <span className="text-xs font-semibold text-[#4B5666] tabular-nums">
                        Section {idx + 1} · {stat?.words ?? 0} words · {stat?.avgWordsPerSentence ?? 0} words/sentence
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => moveChunk(idx, -1)}
                          disabled={idx === 0}
                          aria-label={`Move section ${idx + 1} up`}
                          className="rounded-md border border-[#DCE2EA] p-2 text-[#4B5666] hover:border-[#0B4F8A] hover:text-[#0B4F8A] disabled:opacity-35"
                        >
                          <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => moveChunk(idx, 1)}
                          disabled={idx === lesson.chunks.length - 1}
                          aria-label={`Move section ${idx + 1} down`}
                          className="rounded-md border border-[#DCE2EA] p-2 text-[#4B5666] hover:border-[#0B4F8A] hover:text-[#0B4F8A] disabled:opacity-35"
                        >
                          <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => removeChunk(idx)}
                          disabled={lesson.chunks.length <= 1}
                          aria-label={`Remove section ${idx + 1}`}
                          className="rounded-md border border-[#DCE2EA] p-2 text-[#9A3412] hover:bg-[#FFF7ED] disabled:opacity-35"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <input
                        type="text"
                        aria-label={`Section ${idx + 1} heading`}
                        value={chunk.heading}
                        onChange={(e) => updateChunk(idx, 'heading', e.target.value)}
                        placeholder="Short section heading"
                        className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2 text-[15px] font-semibold text-[#151A22] focus:border-[#0B4F8A] min-h-[42px]"
                      />
                      <textarea
                        rows={3}
                        aria-label={`Section ${idx + 1} body text`}
                        value={chunk.body}
                        onChange={(e) => updateChunk(idx, 'body', e.target.value)}
                        placeholder="Write 3–5 clear sentences using literal, everyday words."
                        className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] leading-relaxed text-[#151A22] focus:border-[#0B4F8A]"
                      />
                      {hasHints ? (
                        <div className="flex items-start gap-2 rounded-lg bg-[#FFF7ED] px-3 py-2 text-xs text-[#9A3412]">
                          <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                          <span>{stat.hints.join(' ')}</span>
                        </div>
                      ) : (
                        stat &&
                        stat.words > 0 && (
                          <p className="flex items-center gap-1.5 text-xs text-[#166534]">
                            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            Clear length and direct phrasing.
                          </p>
                        )
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* 03. Vocabulary Builder */}
          <section className="rounded-xl border border-[#DCE2EA] bg-white p-6" aria-labelledby="sec-vocab">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE2EA]">
              <div>
                <h2 id="sec-vocab" className="text-xl font-semibold text-[#151A22]">
                  03. Vocabulary Flashcards
                </h2>
                <p className="text-xs text-[#4B5666] mt-0.5">
                  Optional term-and-definition pairs displayed as interactive audio flashcards.
                </p>
              </div>
              <button
                type="button"
                onClick={addVocab}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4F8A] bg-[#EAF2FA] px-3.5 py-2 text-xs font-semibold text-[#0B4F8A] hover:bg-[#0B4F8A] hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Term
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#DCE2EA]">
              {lesson.vocabulary.length === 0 && (
                <p className="py-5 text-sm text-[#4B5666]">
                  No vocabulary terms yet. Add terms to help learners review key words offline.
                </p>
              )}
              {lesson.vocabulary.map((item, idx) => (
                <div key={item.id} className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row gap-3 items-start">
                  <input
                    type="text"
                    aria-label={`Term ${idx + 1}`}
                    value={item.term}
                    onChange={(e) => updateVocab(idx, 'term', e.target.value)}
                    placeholder="Key term"
                    className="w-full sm:w-52 rounded-lg border border-[#C5CEDA] bg-white px-3 py-2 text-sm font-semibold text-[#151A22] focus:border-[#0B4F8A] min-h-[42px]"
                  />
                  <input
                    type="text"
                    aria-label={`Definition ${idx + 1}`}
                    value={item.definition}
                    onChange={(e) => updateVocab(idx, 'definition', e.target.value)}
                    placeholder="Short plain-language definition"
                    className="flex-1 w-full rounded-lg border border-[#C5CEDA] bg-white px-3 py-2 text-sm text-[#151A22] focus:border-[#0B4F8A] min-h-[42px]"
                  />
                  <button
                    type="button"
                    onClick={() => removeVocab(idx)}
                    aria-label={`Remove term ${idx + 1}`}
                    className="rounded-md border border-[#DCE2EA] p-2.5 text-[#9A3412] hover:bg-[#FFF7ED] shrink-0"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              ))}
            </div>
          </section>

          {/* 04. Quiz Builder */}
          <section className="rounded-xl border border-[#DCE2EA] bg-white p-6" aria-labelledby="sec-quiz">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#DCE2EA]">
              <div>
                <h2 id="sec-quiz" className="text-xl font-semibold text-[#151A22]">
                  04. Practice Quiz ({lesson.quiz.length} questions)
                </h2>
                <p className="text-xs text-[#4B5666] mt-0.5">
                  Each question offers 4 options (keys 1–4) with immediate, non-punitive feedback.
                </p>
              </div>
              <button
                type="button"
                onClick={addQuizQuestion}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#0B4F8A] bg-[#EAF2FA] px-3.5 py-2 text-xs font-semibold text-[#0B4F8A] hover:bg-[#0B4F8A] hover:text-white transition-colors whitespace-nowrap shrink-0 min-h-[40px]"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Add Question
              </button>
            </div>

            <div className="mt-5 divide-y divide-[#DCE2EA]">
              {lesson.quiz.map((q, qIdx) => (
                <div key={q.id} className="py-6 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <span className="text-xs font-semibold text-[#4B5666] tabular-nums">
                      Question {qIdx + 1} · Choose the correct answer radio button
                    </span>
                    <button
                      type="button"
                      onClick={() => removeQuizQuestion(qIdx)}
                      disabled={lesson.quiz.length <= 1}
                      aria-label={`Remove question ${qIdx + 1}`}
                      className="rounded-md border border-[#DCE2EA] p-2 text-[#9A3412] hover:bg-[#FFF7ED] disabled:opacity-35"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>

                  <input
                    type="text"
                    aria-label={`Question ${qIdx + 1} prompt`}
                    value={q.question}
                    onChange={(e) => updateQuizField(qIdx, { question: e.target.value })}
                    placeholder="Ask one direct question"
                    className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2.5 text-[15px] font-medium text-[#151A22] focus:border-[#0B4F8A] min-h-[44px] mb-3"
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-3">
                    {q.options.map((opt, optIdx) => {
                      const isCorrect = q.correctIndex === optIdx;
                      return (
                        <div
                          key={optIdx}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-1.5 ${
                            isCorrect ? 'border-[#166534] bg-[#ECFDF3]' : 'border-[#DCE2EA] bg-[#F7F8FA]'
                          }`}
                        >
                          <input
                            type="radio"
                            name={`correct-${q.id}`}
                            checked={isCorrect}
                            onChange={() =>
                              updateQuizField(qIdx, {
                                correctIndex: optIdx as 0 | 1 | 2 | 3,
                              })
                            }
                            aria-label={`Mark option ${optIdx + 1} as correct for question ${qIdx + 1}`}
                            className="h-4 w-4 accent-[#166534] shrink-0"
                          />
                          <span className="font-mono text-xs font-semibold text-[#4B5666] w-4 shrink-0">
                            {optIdx + 1}
                          </span>
                          <input
                            type="text"
                            aria-label={`Question ${qIdx + 1} option ${optIdx + 1}`}
                            value={opt}
                            onChange={(e) => {
                              const nextOpts = [...q.options] as [string, string, string, string];
                              nextOpts[optIdx] = e.target.value;
                              updateQuizField(qIdx, { options: nextOpts });
                            }}
                            placeholder={`Option ${String.fromCharCode(65 + optIdx)}`}
                            className="flex-1 min-w-0 bg-transparent py-1 text-sm text-[#151A22] focus:outline-none"
                          />
                        </div>
                      );
                    })}
                  </div>

                  <input
                    type="text"
                    aria-label={`Question ${qIdx + 1} explanation`}
                    value={q.explanation}
                    onChange={(e) => updateQuizField(qIdx, { explanation: e.target.value })}
                    placeholder="Short explanation shown immediately after answering"
                    className="w-full rounded-lg border border-[#C5CEDA] bg-white px-3.5 py-2 text-sm text-[#151A22] focus:border-[#0B4F8A] min-h-[40px]"
                  />
                </div>
              ))}
            </div>
          </section>
        </div>

        {/* Right Sticky Rail: Package Size, Quality Checklist & Drafts */}
        <aside className="lg:sticky lg:top-24 space-y-6">
          <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
            <h2 className="text-base font-semibold text-[#151A22]">Compiled Package</h2>
            <p className="mt-1 text-xs text-[#4B5666] font-mono truncate" title={compiled.filename}>
              {compiled.filename}
            </p>

            <div className="mt-4">
              <div className="flex items-baseline justify-between gap-2">
                <span className="font-mono text-2xl font-semibold text-[#151A22] tabular-nums">
                  {formatBytes(compiled.bytes)}
                </span>
                <span className="text-xs text-[#4B5666] tabular-nums">of 100 KB target</span>
              </div>
              <div className="mt-2 h-2 w-full rounded-full bg-[#F0F3F7] overflow-hidden" aria-hidden="true">
                <div
                  className={`h-full rounded-full transition-all duration-200 ${
                    compiled.withinBudget ? 'bg-[#166534]' : 'bg-[#9A3412]'
                  }`}
                  style={{ width: `${pctBudget}%` }}
                />
              </div>
              <p
                className={`mt-2 flex items-center gap-1.5 text-xs font-medium ${
                  compiled.withinBudget ? 'text-[#166534]' : 'text-[#9A3412]'
                }`}
              >
                {compiled.withinBudget ? (
                  <>
                    <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Under 100 KB · 0 external requests
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    Over 100 KB — shorten text to trim size
                  </>
                )}
              </p>
            </div>

            <div className="mt-5 pt-4 border-t border-[#DCE2EA] space-y-2 text-xs text-[#4B5666] tabular-nums">
              <div className="flex justify-between">
                <span>Reading sections</span>
                <span className="font-semibold text-[#151A22]">{lesson.chunks.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Vocabulary cards</span>
                <span className="font-semibold text-[#151A22]">{lesson.vocabulary.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Practice questions</span>
                <span className="font-semibold text-[#151A22]">{lesson.quiz.length}</span>
              </div>
              <div className="flex justify-between">
                <span>Total words</span>
                <span className="font-semibold text-[#151A22]">{readability.totalWords}</span>
              </div>
            </div>

            <div className="mt-5 space-y-2.5">
              <button
                type="button"
                onClick={onExportHtml}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-[#0B4F8A] px-4 py-2.5 text-sm font-semibold text-white hover:bg-[#083D6B] transition-colors min-h-[44px]"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                Export Offline Lesson
              </button>
              <button
                type="button"
                onClick={onOpenPreview}
                className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-[#C5CEDA] bg-white px-4 py-2.5 text-sm font-semibold text-[#151A22] hover:border-[#0B4F8A] hover:text-[#0B4F8A] transition-colors min-h-[44px]"
              >
                <Eye className="h-4 w-4" aria-hidden="true" />
                Preview as Student
              </button>
              <button
                type="button"
                onClick={onExportJson}
                className="w-full text-center text-xs font-medium text-[#4B5666] hover:text-[#0B4F8A] py-1.5 underline underline-offset-4"
              >
                Download Lesson JSON Backup
              </button>
            </div>
          </div>

          {/* COGA Readability Checklist */}
          <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#151A22]">Plain-Language Check</h2>
            {readability.issues.length === 0 ? (
              <p className="mt-2.5 flex items-start gap-2 text-xs text-[#166534]">
                <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" aria-hidden="true" />
                All COGA Objective 3 checks look good: concise summary, clear chunks, 5-question quiz, and OER credit included.
              </p>
            ) : (
              <ul className="mt-2.5 space-y-2 text-xs text-[#9A3412]">
                {readability.issues.map((issue, i) => (
                  <li key={i} className="flex items-start gap-2">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{issue}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Saved Drafts (IndexedDB) */}
          <div className="rounded-xl border border-[#DCE2EA] bg-white p-5">
            <h2 className="text-sm font-semibold text-[#151A22]">Saved Drafts (IndexedDB)</h2>
            {drafts.length === 0 ? (
              <p className="mt-2 text-xs text-[#4B5666]">
                Save a draft to keep multiple lessons stored locally across refreshes or power cuts.
              </p>
            ) : (
              <ul className="mt-3 divide-y divide-[#DCE2EA]">
                {drafts.map((record) => {
                  const isCurrent = record.lessonId === lesson.lessonId;
                  return (
                    <li key={record.lessonId} className="py-2.5 first:pt-0 last:pb-0 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => onLoadDraft(record)}
                        className="flex items-center gap-2 min-w-0 text-left hover:text-[#0B4F8A]"
                      >
                        <FolderOpen className="h-3.5 w-3.5 shrink-0 text-[#4B5666]" aria-hidden="true" />
                        <span className={`truncate text-xs ${isCurrent ? 'font-semibold text-[#0B4F8A]' : 'text-[#151A22]'}`}>
                          {record.lesson.title || record.lessonId}
                        </span>
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDraft(record.lessonId)}
                        aria-label={`Delete draft ${record.lesson.title}`}
                        className="p-1 text-[#4B5666] hover:text-[#9A3412] shrink-0"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
