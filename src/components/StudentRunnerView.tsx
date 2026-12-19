import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  CheckCircle2,
  Code2,
  Download,
  Mic,
  Pause,
  Play,
  Printer,
  RotateCcw,
  Volume2,
  XCircle,
} from 'lucide-react';
import type {
  LessonPackage,
  ReaderFontSize,
  ReaderPreferences,
  ReaderSpacing,
  ReaderTheme,
  StudentProgress,
} from '../types/lesson';
import type { CompiledLessonResult } from '../lib/lessonCompiler';
import {
  DEFAULT_READER_PREFS,
  getStudentProgress,
  loadReaderPrefs,
  saveReaderPrefs,
  saveStudentProgress,
} from '../lib/indexedDb';
import { formatBytes } from '../lib/readability';
import { getSpeechRecognitionCtor, useSpeechSynthesis } from '../lib/speech';

type RunnerStep = 'overview' | 'read' | 'vocab' | 'quiz';

interface StudentRunnerViewProps {
  lesson: LessonPackage;
  compiled: CompiledLessonResult;
  onExportHtml: () => void;
  onBackToBuilder: () => void;
}

export function StudentRunnerView({
  lesson,
  compiled,
  onExportHtml,
  onBackToBuilder,
}: StudentRunnerViewProps) {
  const [mode, setMode] = useState<'interactive' | 'compiled-iframe'>('interactive');
  const [step, setStep] = useState<RunnerStep>('overview');
  const [chunkIdx, setChunkIdx] = useState(0);
  const [quizIdx, setQuizIdx] = useState(0);
  const [retryQueue, setRetryQueue] = useState<number[] | null>(null);
  const [revealedTerms, setRevealedTerms] = useState<Record<string, boolean>>({});
  const [answers, setAnswers] = useState<Record<string, number>>({});
  const [completedChunks, setCompletedChunks] = useState<string[]>([]);
  const [reviewedTerms, setReviewedTerms] = useState<string[]>([]);
  const [bestScore, setBestScore] = useState(0);
  const [announcement, setAnnouncement] = useState('');
  const [voiceMessage, setVoiceMessage] = useState('');
  const [prefs, setPrefs] = useState<ReaderPreferences>(() =>
    typeof window !== 'undefined' ? loadReaderPrefs() : DEFAULT_READER_PREFS
  );

  const speech = useSpeechSynthesis();
  const hasVoiceInput = useMemo(() => Boolean(getSpeechRecognitionCtor()), []);

  // Load saved local progress from IndexedDB for this lesson
  useEffect(() => {
    let active = true;
    getStudentProgress(lesson.lessonId).then((saved) => {
      if (!active) return;
      if (saved) {
        setCompletedChunks(saved.completedChunks || []);
        setReviewedTerms(saved.reviewedTerms || []);
        setAnswers(saved.answers || {});
        setBestScore(saved.bestScore || 0);
      } else {
        setCompletedChunks([]);
        setReviewedTerms([]);
        setAnswers({});
        setBestScore(0);
      }
      setChunkIdx(0);
      setQuizIdx(0);
      setRetryQueue(null);
      setStep('overview');
    });
    return () => {
      active = false;
    };
  }, [lesson.lessonId]);

  const updatePrefs = (patch: Partial<ReaderPreferences>) => {
    setPrefs((prev) => {
      const next = { ...prev, ...patch };
      saveReaderPrefs(next);
      return next;
    });
  };

  const persistProgress = useCallback(
    (next: {
      completedChunks?: string[];
      reviewedTerms?: string[];
      answers?: Record<string, number>;
      bestScore?: number;
    }) => {
      const payload: StudentProgress = {
        lessonId: lesson.lessonId,
        completedChunks: next.completedChunks ?? completedChunks,
        reviewedTerms: next.reviewedTerms ?? reviewedTerms,
        answers: next.answers ?? answers,
        bestScore: next.bestScore ?? bestScore,
        totalQuestions: lesson.quiz.length,
        lastUpdated: new Date().toISOString(),
      };
      saveStudentProgress(payload);
    },
    [lesson.lessonId, lesson.quiz.length, completedChunks, reviewedTerms, answers, bestScore]
  );

  const correctCount = useMemo(() => {
    return lesson.quiz.reduce((acc, q) => (answers[q.id] === q.correctIndex ? acc + 1 : acc), 0);
  }, [lesson.quiz, answers]);

  const activeIndices = useMemo(() => {
    if (retryQueue) return retryQueue;
    return lesson.quiz.map((_, i) => i);
  }, [lesson.quiz, retryQueue]);

  const markChunkVisited = useCallback(
    (chunkId: string) => {
      setCompletedChunks((prev) => {
        if (prev.includes(chunkId)) return prev;
        const next = [...prev, chunkId];
        persistProgress({ completedChunks: next });
        return next;
      });
    },
    [persistProgress]
  );

  const changeStep = useCallback(
    (nextStep: RunnerStep) => {
      speech.stop();
      setVoiceMessage('');
      setStep(nextStep);
      if (nextStep === 'read' && lesson.chunks[chunkIdx]) {
        markChunkVisited(lesson.chunks[chunkIdx].id);
      }
      const labels: Record<RunnerStep, string> = {
        overview: 'Overview',
        read: 'Reading',
        vocab: 'Vocabulary',
        quiz: 'Practice Quiz',
      };
      document.title = `${lesson.title} — ${labels[nextStep]}`;
    },
    [speech, lesson.chunks, lesson.title, chunkIdx, markChunkVisited]
  );

  const currentReadableText = useCallback(() => {
    if (step === 'overview') return `${lesson.title}. ${lesson.summary}`;
    if (step === 'read' && lesson.chunks[chunkIdx]) {
      return `${lesson.chunks[chunkIdx].heading}. ${lesson.chunks[chunkIdx].body}`;
    }
    if (step === 'vocab') {
      return lesson.vocabulary.map((v) => `${v.term}: ${v.definition}`).join('. ');
    }
    if (step === 'quiz') {
      const qi = activeIndices[quizIdx];
      const q = qi !== undefined ? lesson.quiz[qi] : null;
      if (!q) return 'Quiz complete.';
      return `Question ${qi + 1}. ${q.question}. ${q.options
        .map((opt, idx) => `Option ${idx + 1}: ${opt}`)
        .join('. ')}`;
    }
    return lesson.title;
  }, [step, lesson, chunkIdx, quizIdx, activeIndices]);

  const handleSelectAnswer = useCallback(
    (optionIdx: number) => {
      const qi = activeIndices[quizIdx];
      const q = qi !== undefined ? lesson.quiz[qi] : null;
      if (!q) return;
      const nextAnswers = { ...answers, [q.id]: optionIdx };
      const nextCorrect = lesson.quiz.reduce(
        (acc, item) => (nextAnswers[item.id] === item.correctIndex ? acc + 1 : acc),
        0
      );
      const nextBest = Math.max(bestScore, nextCorrect);
      setAnswers(nextAnswers);
      setBestScore(nextBest);
      persistProgress({ answers: nextAnswers, bestScore: nextBest });
      const isRight = optionIdx === q.correctIndex;
      setAnnouncement(`${isRight ? 'Correct.' : 'Not quite.'} ${q.explanation}`);
    },
    [activeIndices, quizIdx, lesson.quiz, answers, bestScore, persistProgress]
  );

  // Keyboard-first shortcuts (1-4, R, Space, Left/Right or P/N)
  useEffect(() => {
    if (mode !== 'interactive') return;
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select') return;

      const key = e.key.toLowerCase();
      if (key === 'r') {
        e.preventDefault();
        speech.speak(currentReadableText(), prefs.speechRate);
        return;
      }
      if (e.code === 'Space' && speech.speaking) {
        e.preventDefault();
        speech.togglePause();
        return;
      }
      if (step === 'quiz' && ['1', '2', '3', '4'].includes(key)) {
        e.preventDefault();
        handleSelectAnswer(Number(key) - 1);
        return;
      }
      if (key === 'arrowright' || key === 'n') {
        if (step === 'read' && chunkIdx < lesson.chunks.length - 1) {
          e.preventDefault();
          const nextIdx = chunkIdx + 1;
          setChunkIdx(nextIdx);
          if (lesson.chunks[nextIdx]) markChunkVisited(lesson.chunks[nextIdx].id);
        } else if (step === 'quiz') {
          const qi = activeIndices[quizIdx];
          if (qi !== undefined && answers[lesson.quiz[qi].id] !== undefined && quizIdx < activeIndices.length - 1) {
            e.preventDefault();
            setQuizIdx((q) => q + 1);
          }
        }
      }
      if (key === 'arrowleft' || key === 'p') {
        if (step === 'read' && chunkIdx > 0) {
          e.preventDefault();
          setChunkIdx((i) => i - 1);
        } else if (step === 'quiz' && quizIdx > 0) {
          e.preventDefault();
          setQuizIdx((q) => q - 1);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    mode,
    step,
    chunkIdx,
    quizIdx,
    lesson.chunks,
    lesson.quiz,
    activeIndices,
    answers,
    speech,
    prefs.speechRate,
    currentReadableText,
    handleSelectAnswer,
    markChunkVisited,
  ]);

  const handleVoiceAnswer = () => {
    const RecCtor = getSpeechRecognitionCtor();
    if (!RecCtor) {
      setVoiceMessage('On-device voice input is not supported in this browser. Use keys 1–4.');
      return;
    }
    try {
      const rec = new RecCtor();
      rec.lang = 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.processLocally = true;
      setVoiceMessage('Listening locally for option 1, 2, 3, or 4…');
      rec.onresult = (ev) => {
        const spoken = (ev.results[0]?.[0]?.transcript || '').toLowerCase();
        const match = spoken.match(/\b([1-4]|one|two|three|four|a|b|c|d)\b/);
        const lookup: Record<string, number> = {
          '1': 0,
          one: 0,
          a: 0,
          '2': 1,
          two: 1,
          b: 1,
          '3': 2,
          three: 2,
          c: 2,
          '4': 3,
          four: 3,
          d: 3,
        };
        if (match && lookup[match[1]] !== undefined) {
          setVoiceMessage(`Heard "${spoken}". Selected option ${lookup[match[1]] + 1}.`);
          handleSelectAnswer(lookup[match[1]]);
        } else {
          setVoiceMessage(`Heard "${spoken}". Say 1, 2, 3, or 4 to select an option.`);
        }
      };
      rec.onerror = (err) => {
        setVoiceMessage(
          err.error === 'service-not-allowed'
            ? 'On-device speech pack is not installed in this browser. Use keys 1–4 or tap an option.'
            : `Voice input unavailable (${err.error}). Use keys 1–4 or tap an option.`
        );
      };
      rec.start();
    } catch {
      setVoiceMessage('Could not start on-device voice recognition. Use keys 1–4.');
    }
  };

  // Theme tokens matching the standalone compiled HTML output
  const surfaceClasses: Record<ReaderTheme, string> = {
    paper: 'bg-[#F7F8FA] text-[#151A22] border-[#DCE2EA]',
    warm: 'bg-[#F6F1E7] text-[#231D15] border-[#DFD3BF]',
    contrast: 'bg-[#0D1117] text-[#F5F7FA] border-[#3B4656]',
  };
  const cardClasses: Record<ReaderTheme, string> = {
    paper: 'bg-white border-[#DCE2EA] text-[#151A22]',
    warm: 'bg-[#FFFDF8] border-[#DFD3BF] text-[#231D15]',
    contrast: 'bg-[#161B22] border-[#3B4656] text-[#F5F7FA]',
  };
  const mutedText: Record<ReaderTheme, string> = {
    paper: 'text-[#4B5666]',
    warm: 'text-[#5A4F40]',
    contrast: 'text-[#C9D1DB]',
  };
  const fontSizeClass: Record<ReaderFontSize, string> = {
    normal: 'text-[17px]',
    large: 'text-[19px]',
    xlarge: 'text-[22px]',
  };
  const spacingClass: Record<ReaderSpacing, string> = {
    standard: 'leading-[1.55]',
    relaxed: 'leading-[1.85]',
  };

  const activeChunk = lesson.chunks[chunkIdx];
  const quizComplete = step === 'quiz' && quizIdx >= activeIndices.length;
  const activeQIndex = !quizComplete ? activeIndices[quizIdx] : undefined;
  const activeQuestion = activeQIndex !== undefined ? lesson.quiz[activeQIndex] : undefined;
  const selectedAnswer = activeQuestion ? answers[activeQuestion.id] : undefined;
  const missedIndices = lesson.quiz
    .map((q, i) => (answers[q.id] !== q.correctIndex ? i : -1))
    .filter((i) => i >= 0);

  return (
    <div className="mx-auto max-w-[1100px] px-4 sm:px-6 lg:px-8 py-8">
      {/* Preview control bar */}
      <div className="no-print flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-6 mb-6 border-b border-[#DCE2EA]">
        <div>
          <button
            type="button"
            onClick={onBackToBuilder}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0B4F8A] hover:underline mb-1"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            Back to Builder
          </button>
          <h1 className="text-2xl font-bold text-[#151A22]">Student Offline Runner</h1>
          <p className="text-xs text-[#4B5666] mt-0.5 tabular-nums">
            {compiled.filename} · {formatBytes(compiled.bytes)} · 0 external network requests
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg bg-[#F0F3F7] p-1 border border-[#DCE2EA]">
            <button
              type="button"
              onClick={() => setMode('interactive')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                mode === 'interactive'
                  ? 'bg-white text-[#151A22] shadow-sm'
                  : 'text-[#4B5666] hover:text-[#151A22]'
              }`}
            >
              Interactive Preview
            </button>
            <button
              type="button"
              onClick={() => setMode('compiled-iframe')}
              className={`inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
                mode === 'compiled-iframe'
                  ? 'bg-white text-[#151A22] shadow-sm'
                  : 'text-[#4B5666] hover:text-[#151A22]'
              }`}
            >
              <Code2 className="h-3.5 w-3.5" aria-hidden="true" />
              Actual Exported HTML
            </button>
          </div>

          <button
            type="button"
            onClick={onExportHtml}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0B4F8A] px-4 py-2 text-sm font-semibold text-white hover:bg-[#083D6B] transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Export HTML
          </button>
        </div>
      </div>

      {mode === 'compiled-iframe' ? (
        <section className="rounded-xl border border-[#DCE2EA] bg-white overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 bg-[#F0F3F7] border-b border-[#DCE2EA] text-xs text-[#4B5666]">
            <span>
              Running the exact self-contained <span className="font-mono font-semibold text-[#151A22]">{compiled.filename}</span> inside a sandboxed iframe (zero external requests).
            </span>
            <span className="font-mono tabular-nums font-semibold text-[#166534]">
              {formatBytes(compiled.bytes)} / 100 KB
            </span>
          </div>
          <iframe
            title={`Compiled offline lesson: ${lesson.title}`}
            srcDoc={compiled.html}
            sandbox="allow-scripts allow-modals"
            className="w-full h-[680px] border-0 bg-white"
          />
        </section>
      ) : (
        <div className={`print-sheet rounded-2xl border p-5 sm:p-8 transition-colors ${surfaceClasses[prefs.theme]}`}>
          {/* Runner Header */}
          <div className="max-w-[720px] mx-auto">
            <header className="pb-5 border-b border-current/15">
              <p className={`text-xs font-medium ${mutedText[prefs.theme]}`}>{lesson.subject}</p>
              <h2 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">{lesson.title}</h2>
              <div className={`mt-2 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs ${mutedText[prefs.theme]} tabular-nums`}>
                <span>Zero network calls</span>
                <span aria-hidden="true">·</span>
                <span>Progress saved locally (IndexedDB)</span>
                <span aria-hidden="true">·</span>
                <span>
                  Quiz: {correctCount}/{lesson.quiz.length} correct
                </span>
              </div>

              <nav className="no-print mt-5 flex flex-wrap gap-2" aria-label="Student lesson steps">
                {(
                  [
                    ['overview', '1. Overview'],
                    ['read', '2. Reading'],
                    ['vocab', '3. Vocabulary'],
                    ['quiz', '4. Practice Quiz'],
                  ] as [RunnerStep, string][]
                ).map(([key, label]) => {
                  const active = step === key;
                  return (
                    <button
                      key={key}
                      type="button"
                      onClick={() => changeStep(key)}
                      aria-current={active ? 'step' : undefined}
                      className={`rounded-lg px-3.5 py-2 text-sm font-semibold border transition-colors whitespace-nowrap shrink-0 min-h-[44px] ${
                        active
                          ? prefs.theme === 'contrast'
                            ? 'bg-[#79C0FF] border-[#79C0FF] text-[#0D1117]'
                            : 'bg-[#0B4F8A] border-[#0B4F8A] text-white'
                          : prefs.theme === 'contrast'
                          ? 'bg-[#161B22] border-[#3B4656] text-[#F5F7FA] hover:border-[#79C0FF]'
                          : 'bg-white border-[#C5CEDA] text-[#151A22] hover:border-[#0B4F8A]'
                      }`}
                    >
                      {label}
                    </button>
                  );
                })}
              </nav>
            </header>

            {/* Personalization Toolbar (COGA Objective 8) */}
            <div
              className={`no-print my-5 flex flex-wrap items-center gap-x-4 gap-y-2.5 rounded-xl border p-3 text-xs ${
                prefs.theme === 'contrast'
                  ? 'bg-[#1F2630] border-[#3B4656] text-[#C9D1DB]'
                  : 'bg-white/70 border-[#DCE2EA] text-[#4B5666]'
              }`}
              role="region"
              aria-label="Reader display preferences"
            >
              <div className="inline-flex items-center gap-1" role="group" aria-label="Color theme">
                <span className="mr-1 font-semibold">Theme:</span>
                {(['paper', 'warm', 'contrast'] as ReaderTheme[]).map((t) => (
                  <button
                    key={t}
                    type="button"
                    aria-pressed={prefs.theme === t}
                    onClick={() => updatePrefs({ theme: t })}
                    className={`rounded-md px-2.5 py-1 font-semibold border min-h-[34px] capitalize ${
                      prefs.theme === t
                        ? 'border-[#0B4F8A] bg-[#EAF2FA] text-[#0B4F8A]'
                        : 'border-current/20 hover:border-current/50'
                    }`}
                  >
                    {t === 'contrast' ? 'High Contrast' : t}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1" role="group" aria-label="Font size">
                <span className="mr-1 font-semibold">Size:</span>
                {([
                  ['normal', 'A'],
                  ['large', 'A+'],
                  ['xlarge', 'A++'],
                ] as [ReaderFontSize, string][]).map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    aria-pressed={prefs.fontSize === val}
                    onClick={() => updatePrefs({ fontSize: val })}
                    className={`rounded-md px-2.5 py-1 font-semibold border min-h-[34px] ${
                      prefs.fontSize === val
                        ? 'border-[#0B4F8A] bg-[#EAF2FA] text-[#0B4F8A]'
                        : 'border-current/20 hover:border-current/50'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1" role="group" aria-label="Line spacing">
                <span className="mr-1 font-semibold">Space:</span>
                {(['standard', 'relaxed'] as ReaderSpacing[]).map((sp) => (
                  <button
                    key={sp}
                    type="button"
                    aria-pressed={prefs.spacing === sp}
                    onClick={() => updatePrefs({ spacing: sp })}
                    className={`rounded-md px-2.5 py-1 font-semibold border min-h-[34px] capitalize ${
                      prefs.spacing === sp
                        ? 'border-[#0B4F8A] bg-[#EAF2FA] text-[#0B4F8A]'
                        : 'border-current/20 hover:border-current/50'
                    }`}
                  >
                    {sp}
                  </button>
                ))}
              </div>

              <div className="inline-flex items-center gap-1.5">
                <label htmlFor="preview-voice-rate" className="font-semibold">
                  Speed:
                </label>
                <select
                  id="preview-voice-rate"
                  value={String(prefs.speechRate)}
                  onChange={(e) => updatePrefs({ speechRate: parseFloat(e.target.value) })}
                  className="rounded-md border border-current/25 bg-transparent px-2 py-1 font-semibold min-h-[34px]"
                >
                  <option value="0.8" className="text-[#151A22]">0.8x</option>
                  <option value="0.95" className="text-[#151A22]">1.0x</option>
                  <option value="1.2" className="text-[#151A22]">1.2x</option>
                </select>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                className="ml-auto inline-flex items-center gap-1.5 rounded-md border border-current/25 px-2.5 py-1 font-semibold hover:border-current/60 min-h-[34px]"
              >
                <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                Print
              </button>
            </div>

            {/* Active Step Card */}
            <div className={`rounded-xl border p-6 sm:p-8 ${cardClasses[prefs.theme]} ${fontSizeClass[prefs.fontSize]} ${spacingClass[prefs.spacing]}`}>
              {step === 'overview' && (
                <div>
                  <h3 className="text-xl font-bold">Start Here</h3>
                  {lesson.summary && (
                    <div
                      className={`mt-4 rounded-xl border p-4 ${
                        prefs.theme === 'contrast'
                          ? 'bg-[#172A3D] border-[#79C0FF]/40'
                          : 'bg-[#EAF2FA] border-[#0B4F8A]/20'
                      }`}
                    >
                      <p className="text-xs font-semibold uppercase tracking-wide mb-1 opacity-80">
                        Lesson Summary
                      </p>
                      <p>{lesson.summary}</p>
                    </div>
                  )}
                  <p className={`mt-4 text-[0.95em] ${mutedText[prefs.theme]}`}>
                    Study one short section at a time. You can listen aloud with your device’s built-in voice, take the quiz with no countdown timer, and save your progress locally.
                  </p>
                  <p className={`mt-4 text-xs tabular-nums ${mutedText[prefs.theme]}`}>
                    {lesson.chunks.length} reading sections ({completedChunks.length} visited) · {lesson.vocabulary.length} terms · {lesson.quiz.length} practice questions
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => changeStep('read')}
                      className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold min-h-[44px] ${
                        prefs.theme === 'contrast'
                          ? 'bg-[#79C0FF] text-[#0D1117]'
                          : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                      }`}
                    >
                      {completedChunks.length > 0 ? 'Continue Reading' : 'Begin Reading'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => speech.speak(currentReadableText(), prefs.speechRate)}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Read Summary (R)
                    </button>
                  </div>
                </div>
              )}

              {step === 'read' && activeChunk && (
                <div>
                  <div className={`flex items-center justify-between text-xs tabular-nums ${mutedText[prefs.theme]}`}>
                    <span>
                      Section {chunkIdx + 1} of {lesson.chunks.length}
                    </span>
                    <span>
                      {Math.round(((chunkIdx + 1) / Math.max(1, lesson.chunks.length)) * 100)}%
                    </span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-current/10 overflow-hidden" aria-hidden="true">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        prefs.theme === 'contrast' ? 'bg-[#79C0FF]' : 'bg-[#0B4F8A]'
                      }`}
                      style={{ width: `${((chunkIdx + 1) / Math.max(1, lesson.chunks.length)) * 100}%` }}
                    />
                  </div>

                  <h3 className="mt-5 text-2xl font-bold">{activeChunk.heading}</h3>
                  <p className="mt-3 max-w-[65ch]">{activeChunk.body}</p>

                  <div className="mt-6 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      onClick={() => speech.speak(currentReadableText(), prefs.speechRate)}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold min-h-[44px]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Listen (R)
                    </button>
                    {speech.speaking && (
                      <button
                        type="button"
                        onClick={speech.togglePause}
                        className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold min-h-[44px]"
                      >
                        {speech.paused ? (
                          <>
                            <Play className="h-4 w-4" aria-hidden="true" />
                            Resume (Space)
                          </>
                        ) : (
                          <>
                            <Pause className="h-4 w-4" aria-hidden="true" />
                            Pause (Space)
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  <div className="mt-7 pt-5 border-t border-current/15 flex flex-wrap items-center justify-between gap-3">
                    <button
                      type="button"
                      disabled={chunkIdx === 0}
                      onClick={() => {
                        speech.stop();
                        setChunkIdx((i) => i - 1);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold disabled:opacity-35 min-h-[44px]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Previous (P)
                    </button>
                    {chunkIdx < lesson.chunks.length - 1 ? (
                      <button
                        type="button"
                        onClick={() => {
                          speech.stop();
                          const next = chunkIdx + 1;
                          setChunkIdx(next);
                          if (lesson.chunks[next]) markChunkVisited(lesson.chunks[next].id);
                        }}
                        className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold min-h-[44px] ${
                          prefs.theme === 'contrast'
                            ? 'bg-[#79C0FF] text-[#0D1117]'
                            : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                        }`}
                      >
                        Next Section (N)
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={() => changeStep(lesson.vocabulary.length ? 'vocab' : 'quiz')}
                        className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold min-h-[44px] ${
                          prefs.theme === 'contrast'
                            ? 'bg-[#79C0FF] text-[#0D1117]'
                            : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                        }`}
                      >
                        {lesson.vocabulary.length ? 'Go to Vocabulary' : 'Go to Practice Quiz'}
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                </div>
              )}

              {step === 'vocab' && (
                <div>
                  <h3 className="text-2xl font-bold">Key Vocabulary</h3>
                  <p className={`mt-1 text-sm ${mutedText[prefs.theme]}`}>
                    Reveal each card to review its plain-language meaning or hear it read aloud.
                  </p>
                  <div className="mt-5 space-y-3">
                    {lesson.vocabulary.map((item) => {
                      const open = Boolean(revealedTerms[item.id]);
                      return (
                        <div key={item.id} className="rounded-xl border border-current/20 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-bold text-lg">{item.term}</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => speech.speak(`${item.term}. ${item.definition}`, prefs.speechRate)}
                                className="inline-flex items-center gap-1 rounded-md border border-current/25 px-3 py-1.5 text-xs font-semibold min-h-[38px]"
                              >
                                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                                Listen
                              </button>
                              <button
                                type="button"
                                aria-expanded={open}
                                onClick={() => {
                                  setRevealedTerms((prev) => ({ ...prev, [item.id]: !open }));
                                  setReviewedTerms((prev) => {
                                    if (prev.includes(item.id)) return prev;
                                    const next = [...prev, item.id];
                                    persistProgress({ reviewedTerms: next });
                                    return next;
                                  });
                                }}
                                className="rounded-md border border-current/25 px-3 py-1.5 text-xs font-semibold min-h-[38px]"
                              >
                                {open ? 'Hide' : 'Show Meaning'}
                              </button>
                            </div>
                          </div>
                          {open && <p className="mt-3 text-[0.95em]">{item.definition}</p>}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-7 pt-5 border-t border-current/15 flex flex-wrap justify-between gap-3">
                    <button
                      type="button"
                      onClick={() => changeStep('read')}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold min-h-[44px]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Back to Reading
                    </button>
                    <button
                      type="button"
                      onClick={() => changeStep('quiz')}
                      className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold min-h-[44px] ${
                        prefs.theme === 'contrast'
                          ? 'bg-[#79C0FF] text-[#0D1117]'
                          : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                      }`}
                    >
                      Start Practice Quiz
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}

              {step === 'quiz' && quizComplete && (
                <div>
                  <h3 className="text-2xl font-bold">Practice Complete</h3>
                  <div
                    className={`mt-4 rounded-xl border p-5 ${
                      prefs.theme === 'contrast'
                        ? 'bg-[#102A16] border-[#7EE787]/40'
                        : 'bg-[#ECFDF3] border-[#166534]/25 text-[#166534]'
                    }`}
                  >
                    <p className="text-lg font-bold tabular-nums">
                      You answered {correctCount} out of {lesson.quiz.length} questions correctly.
                    </p>
                    <p className="text-sm mt-1 tabular-nums">
                      Best saved score on this device: {bestScore}/{lesson.quiz.length}.
                    </p>
                  </div>
                  <div className="mt-6 flex flex-wrap gap-3">
                    {missedIndices.length > 0 && (
                      <button
                        type="button"
                        onClick={() => {
                          const nextAnswers = { ...answers };
                          missedIndices.forEach((mi) => delete nextAnswers[lesson.quiz[mi].id]);
                          setAnswers(nextAnswers);
                          persistProgress({ answers: nextAnswers });
                          setRetryQueue(missedIndices);
                          setQuizIdx(0);
                        }}
                        className={`inline-flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-semibold min-h-[44px] ${
                          prefs.theme === 'contrast'
                            ? 'bg-[#79C0FF] text-[#0D1117]'
                            : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                        }`}
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Retry {missedIndices.length} Missed Question{missedIndices.length === 1 ? '' : 's'}
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setAnswers({});
                        persistProgress({ answers: {} });
                        setRetryQueue(null);
                        setQuizIdx(0);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2.5 text-sm font-semibold min-h-[44px]"
                    >
                      Practice All Again
                    </button>
                  </div>
                </div>
              )}

              {step === 'quiz' && !quizComplete && activeQuestion && activeQIndex !== undefined && (
                <div>
                  <div className={`flex items-center justify-between text-xs tabular-nums ${mutedText[prefs.theme]}`}>
                    <span>
                      Question {activeQIndex + 1} of {lesson.quiz.length}
                    </span>
                    <span>No countdown timer</span>
                  </div>
                  <div className="mt-2 h-2 w-full rounded-full bg-current/10 overflow-hidden" aria-hidden="true">
                    <div
                      className={`h-full rounded-full transition-all duration-200 ${
                        prefs.theme === 'contrast' ? 'bg-[#79C0FF]' : 'bg-[#0B4F8A]'
                      }`}
                      style={{ width: `${((quizIdx + 1) / Math.max(1, activeIndices.length)) * 100}%` }}
                    />
                  </div>

                  <h3 className="mt-5 text-xl font-bold">{activeQuestion.question}</h3>

                  <div className="mt-5 space-y-2.5">
                    {activeQuestion.options.map((opt, optIdx) => {
                      const hasAns = selectedAnswer !== undefined;
                      const isCorrect = optIdx === activeQuestion.correctIndex;
                      const isChosen = optIdx === selectedAnswer;
                      let stateClass =
                        prefs.theme === 'contrast'
                          ? 'border-[#3B4656] hover:border-[#79C0FF]'
                          : 'border-[#DCE2EA] hover:border-[#0B4F8A] hover:bg-[#EAF2FA]/50';
                      if (hasAns) {
                        if (isCorrect) {
                          stateClass =
                            prefs.theme === 'contrast'
                              ? 'border-[#7EE787] bg-[#102A16] text-[#7EE787]'
                              : 'border-[#166534] bg-[#ECFDF3] text-[#166534] font-semibold';
                        } else if (isChosen) {
                          stateClass =
                            prefs.theme === 'contrast'
                              ? 'border-[#FFA657] bg-[#331E0D] text-[#FFA657]'
                              : 'border-[#9A3412] bg-[#FFF7ED] text-[#9A3412]';
                        }
                      }
                      return (
                        <button
                          key={optIdx}
                          type="button"
                          onClick={() => handleSelectAnswer(optIdx)}
                          className={`w-full flex items-start gap-3 text-left rounded-xl border p-3.5 transition-colors min-h-[50px] ${stateClass}`}
                        >
                          <span className="font-mono text-xs font-bold border border-current rounded px-2 py-0.5 shrink-0 mt-0.5">
                            {optIdx + 1}
                          </span>
                          <span className="flex-1 text-[0.95em]">{opt}</span>
                          {hasAns && isCorrect && (
                            <CheckCircle2 className="h-5 w-5 shrink-0 mt-0.5" aria-label="Correct answer" />
                          )}
                          {hasAns && isChosen && !isCorrect && (
                            <XCircle className="h-5 w-5 shrink-0 mt-0.5" aria-label="Your selected answer" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {selectedAnswer !== undefined && (
                    <div
                      role="status"
                      className={`mt-4 rounded-xl border p-4 text-sm ${
                        selectedAnswer === activeQuestion.correctIndex
                          ? prefs.theme === 'contrast'
                            ? 'border-[#7EE787] bg-[#102A16] text-[#7EE787]'
                            : 'border-[#166534]/40 bg-[#ECFDF3] text-[#166534]'
                          : prefs.theme === 'contrast'
                          ? 'border-[#FFA657] bg-[#331E0D] text-[#FFA657]'
                          : 'border-[#9A3412]/40 bg-[#FFF7ED] text-[#9A3412]'
                      }`}
                    >
                      <span className="font-bold">
                        {selectedAnswer === activeQuestion.correctIndex
                          ? 'Correct. '
                          : 'Not quite — review this idea: '}
                      </span>
                      {activeQuestion.explanation}
                    </div>
                  )}

                  <div className="mt-5 flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => speech.speak(currentReadableText(), prefs.speechRate)}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold min-h-[42px]"
                    >
                      <Volume2 className="h-4 w-4" aria-hidden="true" />
                      Read Question (R)
                    </button>
                    {hasVoiceInput && (
                      <button
                        type="button"
                        onClick={handleVoiceAnswer}
                        className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold min-h-[42px]"
                      >
                        <Mic className="h-4 w-4" aria-hidden="true" />
                        Voice Answer (Local)
                      </button>
                    )}
                  </div>
                  {voiceMessage && (
                    <p className={`mt-2 text-xs ${mutedText[prefs.theme]}`} role="status">
                      {voiceMessage}
                    </p>
                  )}

                  <div className="mt-7 pt-5 border-t border-current/15 flex flex-wrap justify-between gap-3">
                    <button
                      type="button"
                      disabled={quizIdx === 0}
                      onClick={() => {
                        speech.stop();
                        setVoiceMessage('');
                        setQuizIdx((q) => q - 1);
                      }}
                      className="inline-flex items-center gap-2 rounded-lg border border-current/25 px-4 py-2 text-sm font-semibold disabled:opacity-35 min-h-[44px]"
                    >
                      <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                      Previous
                    </button>
                    <button
                      type="button"
                      disabled={selectedAnswer === undefined}
                      onClick={() => {
                        speech.stop();
                        setVoiceMessage('');
                        setQuizIdx((q) => q + 1);
                      }}
                      className={`inline-flex items-center gap-2 rounded-lg px-5 py-2 text-sm font-semibold disabled:opacity-40 min-h-[44px] ${
                        prefs.theme === 'contrast'
                          ? 'bg-[#79C0FF] text-[#0D1117]'
                          : 'bg-[#0B4F8A] text-white hover:bg-[#083D6B]'
                      }`}
                    >
                      {quizIdx < activeIndices.length - 1 ? 'Next Question' : 'View Summary'}
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                </div>
              )}
            </div>

            <footer className={`mt-6 pt-4 border-t border-current/15 text-xs ${mutedText[prefs.theme]}`}>
              <p>
                <strong>Attribution:</strong> {lesson.attribution}
              </p>
              <p className="mt-1">
                Shortcuts: <span className="font-mono">←/→</span> or <span className="font-mono">P/N</span> move · <span className="font-mono">R</span> read aloud · <span className="font-mono">Space</span> pause · <span className="font-mono">1–4</span> answer quiz
              </p>
            </footer>
            <div className="sr-only" aria-live="polite" aria-atomic="true">
              {announcement}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
