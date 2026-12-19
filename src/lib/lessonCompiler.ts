import type { LessonPackage } from '../types/lesson';
import { slugifyLessonId } from '../data/sampleLessons';

export const BYTE_BUDGET = 100 * 1024; // 100 KB target ceiling

export interface CompiledLessonResult {
  html: string;
  bytes: number;
  filename: string;
  externalRequests: number;
  withinBudget: boolean;
}

function escapeHtml(input: string): string {
  return String(input)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeJsonForScript(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export function compileLessonPackage(lesson: LessonPackage): CompiledLessonResult {
  const safeSlug = slugifyLessonId(lesson.lessonId || lesson.title);
  const filename = `${safeSlug}.html`;
  const normalized: LessonPackage = {
    schemaVersion: lesson.schemaVersion || '1.0',
    lessonId: safeSlug,
    title: lesson.title.trim() || 'Untitled Offline Lesson',
    subject: lesson.subject.trim() || 'Open Educational Resource',
    summary: lesson.summary.trim(),
    attribution:
      lesson.attribution.trim() ||
      'Open Educational Resource compiled with Zero-Signal Lesson Packager.',
    chunks: lesson.chunks.filter((c) => c.heading.trim() || c.body.trim()),
    vocabulary: lesson.vocabulary.filter((v) => v.term.trim() || v.definition.trim()),
    quiz: lesson.quiz.filter((q) => q.question.trim()),
    createdAt: lesson.createdAt || new Date().toISOString(),
  };

  const titleEsc = escapeHtml(normalized.title);
  const jsonPayload = safeJsonForScript(normalized);

  // Build printable low-ink worksheet HTML directly so even with JS disabled or when printed it shows everything cleanly
  const printChunksHtml = normalized.chunks
    .map(
      (c, i) =>
        `<section class="ws-block"><h3>${i + 1}. ${escapeHtml(c.heading)}</h3><p>${escapeHtml(c.body)}</p></section>`
    )
    .join('\n');

  const printVocabHtml = normalized.vocabulary.length
    ? `<section class="ws-section"><h2>Key Vocabulary</h2><dl class="ws-vocab">${normalized.vocabulary
        .map((v) => `<div><dt>${escapeHtml(v.term)}</dt><dd>${escapeHtml(v.definition)}</dd></div>`)
        .join('\n')}</dl></section>`
    : '';

  const printQuizHtml = normalized.quiz.length
    ? `<section class="ws-section"><h2>Practice Questions</h2>${normalized.quiz
        .map(
          (q, idx) =>
            `<div class="ws-q"><p><strong>${idx + 1}. ${escapeHtml(q.question)}</strong></p><ul>${q.options
              .map((opt, oi) => `<li>&#9744; ${String.fromCharCode(65 + oi)}. ${escapeHtml(opt)}</li>`)
              .join('')}</ul></div>`
        )
        .join('\n')}</section>`
    : '';

  const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>${titleEsc} — Offline Lesson</title>
<style>
:root{--bg:#f7f8fa;--surface:#ffffff;--muted:#f0f3f7;--ink:#151a22;--ink2:#4b5666;--line:#d8dfe8;--accent:#0b4f8a;--accent-h:#083d6b;--accent-soft:#eaf2fa;--ok:#166534;--ok-bg:#ecfdf3;--warn:#9a3412;--warn-bg:#fff7ed;--fs:18px;--lh:1.68;--font-body:system-ui,-apple-system,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;--font-read:Georgia,"Times New Roman",serif}
html[data-theme="warm"]{--bg:#f6f1e7;--surface:#fffdf8;--muted:#efe8da;--ink:#231d15;--ink2:#5a4f40;--line:#dfd3bf;--accent:#134e6f;--accent-h:#0c3750;--accent-soft:#e6eef2;--ok:#165b33;--ok-bg:#eaf6ee;--warn:#8c320d;--warn-bg:#fdf0e6}
html[data-theme="contrast"]{--bg:#0d1117;--surface:#161b22;--muted:#1f2630;--ink:#f5f7fa;--ink2:#c9d1db;--line:#3b4656;--accent:#79c0ff;--accent-h:#a5d6ff;--accent-soft:#172a3d;--ok:#7ee787;--ok-bg:#102a16;--warn:#ffa657;--warn-bg:#331e0d}
html[data-size="large"]{--fs:20px}
html[data-size="xlarge"]{--fs:23px}
html[data-space="standard"]{--lh:1.5}
html[data-space="relaxed"]{--lh:1.85}
*{box-sizing:border-box}
body{margin:0;background:var(--bg);color:var(--ink);font-family:var(--font-body);font-size:var(--fs);line-height:var(--lh);-webkit-font-smoothing:antialiased}
.skip{position:absolute;left:-9999px;top:0;background:var(--accent);color:var(--bg);padding:.6rem 1rem;z-index:50;text-decoration:none;font-weight:600}
.skip:focus{left:.5rem;top:.5rem;border-radius:6px}
:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.wrap{max-width:740px;margin:0 auto;padding:1.25rem 1rem 3rem}
header.top{border-bottom:1px solid var(--line);padding-bottom:1rem;margin-bottom:1.25rem}
.kicker{font-size:.78rem;color:var(--ink2);margin:0 0 .35rem;letter-spacing:.01em}
h1{font-size:1.75rem;line-height:1.22;margin:0 0 .45rem;font-weight:700}
h2{font-size:1.3rem;line-height:1.3;margin:0 0 .75rem}
h3{font-size:1.08rem;line-height:1.35;margin:0 0 .4rem}
.meta{font-size:.82rem;color:var(--ink2);display:flex;flex-wrap:wrap;gap:.45rem .85rem;align-items:center}
nav.steps{display:flex;flex-wrap:wrap;gap:.45rem;margin:1rem 0 1.15rem}
nav.steps button{appearance:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:.88rem;font-weight:600;padding:.55rem .9rem;border-radius:8px;cursor:pointer;min-height:44px}
nav.steps button[aria-current="step"]{background:var(--accent);border-color:var(--accent);color:var(--bg)}
html[data-theme="paper"] nav.steps button[aria-current="step"],html[data-theme="warm"] nav.steps button[aria-current="step"]{color:#fff}
.toolbar{display:flex;flex-wrap:wrap;gap:.5rem .9rem;align-items:center;padding:.75rem .9rem;background:var(--muted);border:1px solid var(--line);border-radius:10px;margin-bottom:1.25rem;font-size:.8rem;color:var(--ink2)}
.tg{display:inline-flex;align-items:center;gap:.3rem}
.tg button{appearance:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:.78rem;font-weight:600;padding:.35rem .6rem;border-radius:6px;cursor:pointer;min-height:36px}
.tg button[aria-pressed="true"]{background:var(--accent-soft);border-color:var(--accent);color:var(--accent)}
.card{background:var(--surface);border:1px solid var(--line);border-radius:12px;padding:1.5rem;margin-bottom:1.25rem}
.read-body{font-family:var(--font-read);margin:.6rem 0 0}
.btn{appearance:none;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:.92rem;font-weight:600;padding:.65rem 1.1rem;border-radius:8px;cursor:pointer;min-height:44px;display:inline-flex;align-items:center;justify-content:center;gap:.4rem}
.btn:hover:not(:disabled){border-color:var(--accent)}
.btn:disabled{opacity:.45;cursor:not-allowed}
.btn-primary{background:var(--accent);border-color:var(--accent);color:#fff}
html[data-theme="contrast"] .btn-primary{color:#0d1117}
.btn-primary:hover:not(:disabled){background:var(--accent-h)}
.row{display:flex;flex-wrap:wrap;gap:.65rem;align-items:center;justify-content:space-between;margin-top:1.25rem}
.actions{display:flex;flex-wrap:wrap;gap:.55rem;align-items:center}
.summary-box{background:var(--accent-soft);border:1px solid var(--line);border-radius:10px;padding:1rem 1.15rem;margin:1rem 0}
.summary-box strong{display:block;font-size:.82rem;color:var(--accent);margin-bottom:.25rem}
.opt{display:flex;width:100%;text-align:left;align-items:flex-start;gap:.75rem;border:1px solid var(--line);background:var(--surface);color:var(--ink);font:inherit;font-size:.95rem;padding:.85rem 1rem;border-radius:9px;cursor:pointer;margin-bottom:.6rem;min-height:48px}
.opt:hover{border-color:var(--accent);background:var(--accent-soft)}
.opt.selected{border-color:var(--accent);background:var(--accent-soft)}
.opt.correct{border-color:var(--ok);background:var(--ok-bg);color:var(--ok);font-weight:600}
.opt.wrong{border-color:var(--warn);background:var(--warn-bg);color:var(--warn)}
.key{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-size:.8rem;font-weight:700;border:1px solid currentColor;border-radius:5px;min-width:1.6rem;height:1.6rem;display:inline-flex;align-items:center;justify-content:center;flex-shrink:0;margin-top:.1rem}
.feedback{margin-top:.9rem;padding:.9rem 1rem;border-radius:9px;border:1px solid var(--line);font-size:.94rem}
.feedback.ok{background:var(--ok-bg);border-color:var(--ok);color:var(--ok)}
.feedback.warn{background:var(--warn-bg);border-color:var(--warn);color:var(--warn)}
.vocab-list{display:grid;gap:.8rem}
.vcard{border:1px solid var(--line);border-radius:10px;padding:1rem 1.1rem;background:var(--surface)}
.vhead{display:flex;justify-content:space-between;align-items:center;gap:.75rem}
.vterm{font-weight:700;font-size:1.05rem}
.progress-track{height:8px;background:var(--muted);border-radius:99px;overflow:hidden;margin:.6rem 0 1rem}
.progress-fill{height:100%;background:var(--accent);transition:width .2s ease}
.hint{font-size:.8rem;color:var(--ink2);margin-top:.75rem}
.sr-only{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0,0,0,0);white-space:nowrap}
footer.attr{margin-top:2rem;padding-top:1rem;border-top:1px solid var(--line);font-size:.8rem;color:var(--ink2)}
.print-only{display:none}
@media print{
  body{background:#fff!important;color:#000!important;font-size:12pt!important;line-height:1.45!important}
  .no-print{display:none!important}
  .print-only{display:block!important}
  .wrap{max-width:100%!important;padding:0!important}
  .card{border:none!important;padding:0!important;background:#fff!important}
  .ws-block,.ws-q{break-inside:avoid;margin-bottom:.9rem}
  .ws-vocab div{margin-bottom:.4rem}
  .ws-vocab dt{font-weight:700;display:inline}
  .ws-vocab dd{display:inline;margin-left:.35rem}
  .ws-q ul{list-style:none;padding-left:0;margin:.3rem 0 0}
  .ws-q li{margin:.15rem 0}
}
@media (prefers-reduced-motion:reduce){*{transition:none!important}}
</style>
</head>
<body>
<a class="skip" href="#main-content">Skip to lesson content</a>
<div class="wrap">
  <header class="top">
    <p class="kicker" id="lesson-subject">${escapeHtml(normalized.subject)}</p>
    <h1>${titleEsc}</h1>
    <div class="meta">
      <span>Works offline (0 external requests)</span>
      <span aria-hidden="true">·</span>
      <span id="save-note">Progress saved on this device</span>
      <span aria-hidden="true">·</span>
      <span id="score-pill"></span>
    </div>
    <nav class="steps no-print" aria-label="Lesson steps">
      <button type="button" data-step="overview" aria-current="step">1. Overview</button>
      <button type="button" data-step="read">2. Reading</button>
      <button type="button" data-step="vocab">3. Vocabulary</button>
      <button type="button" data-step="quiz">4. Practice Quiz</button>
    </nav>
  </header>

  <div class="toolbar no-print" role="region" aria-label="Reading preferences">
    <div class="tg" role="group" aria-label="Color theme">
      <span>Theme:</span>
      <button type="button" data-theme-set="paper" aria-pressed="true">Paper</button>
      <button type="button" data-theme-set="warm" aria-pressed="false">Warm</button>
      <button type="button" data-theme-set="contrast" aria-pressed="false">High Contrast</button>
    </div>
    <div class="tg" role="group" aria-label="Text size">
      <span>Size:</span>
      <button type="button" data-size-set="normal" aria-pressed="true">A</button>
      <button type="button" data-size-set="large" aria-pressed="false">A+</button>
      <button type="button" data-size-set="xlarge" aria-pressed="false">A++</button>
    </div>
    <div class="tg" role="group" aria-label="Line spacing">
      <span>Space:</span>
      <button type="button" data-space-set="standard" aria-pressed="false">Standard</button>
      <button type="button" data-space-set="relaxed" aria-pressed="true">Relaxed</button>
    </div>
    <div class="tg">
      <label for="rate-select">Voice:</label>
      <select id="rate-select" aria-label="Speech playback speed" style="font:inherit;padding:.25rem .4rem;border-radius:6px;border:1px solid var(--line);background:var(--surface);color:var(--ink);min-height:36px">
        <option value="0.8">0.8x</option>
        <option value="0.95" selected>1.0x</option>
        <option value="1.2">1.2x</option>
      </select>
    </div>
    <button type="button" class="btn" style="min-height:36px;padding:.25rem .7rem;font-size:.78rem" id="print-btn">Print worksheet</button>
  </div>

  <main id="main-content" class="no-print" tabindex="-1"></main>
  <div id="live-region" class="sr-only" aria-live="polite" aria-atomic="true"></div>

  <article class="print-only" aria-label="Printable worksheet">
    ${normalized.summary ? `<p><strong>Summary:</strong> ${escapeHtml(normalized.summary)}</p>` : ''}
    <h2>Reading Notes</h2>
    ${printChunksHtml}
    ${printVocabHtml}
    ${printQuizHtml}
  </article>

  <footer class="attr">
    <p style="margin:0 0 .35rem"><strong>License &amp; Attribution:</strong> ${escapeHtml(normalized.attribution)}</p>
    <p style="margin:0">Compiled with Zero-Signal Lesson Packager · Keyboard: ←/→ or P/N navigate · R read aloud · Space pause/resume · 1–4 answer quiz</p>
  </footer>
</div>

<script type="application/json" id="lesson-data">${jsonPayload}</script>
<script>
(function(){
  "use strict";
  var data = JSON.parse(document.getElementById("lesson-data").textContent || "{}");
  var DB_NAME = "zs-student-progress-v1";
  var STORE = "progress";
  var mainEl = document.getElementById("main-content");
  var liveEl = document.getElementById("live-region");
  var saveNote = document.getElementById("save-note");
  var scorePill = document.getElementById("score-pill");
  var rateEl = document.getElementById("rate-select");
  var stepBtns = document.querySelectorAll("nav.steps button");
  var state = {
    step: "overview",
    chunkIdx: 0,
    quizIdx: 0,
    retryQueue: null,
    revealed: {},
    answers: {},
    completedChunks: {},
    reviewedTerms: {},
    bestScore: 0,
    speaking: false,
    voiceMsg: ""
  };
  var hasSpeech = "speechSynthesis" in window;
  var RecCtor = window.SpeechRecognition || window.webkitSpeechRecognition || null;
  var dbRef = null;

  function announce(msg){ liveEl.textContent = ""; setTimeout(function(){ liveEl.textContent = msg; }, 20); }
  function esc(s){ return String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;"); }

  function openDb(cb){
    if(!("indexedDB" in window)){ saveNote.textContent = "Session memory only"; return cb(null); }
    try{
      var req = window.indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = function(){
        var db = req.result;
        if(!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE, { keyPath: "lessonId" });
      };
      req.onsuccess = function(){ dbRef = req.result; cb(dbRef); };
      req.onerror = function(){ saveNote.textContent = "Session memory only"; cb(null); };
    }catch(e){ saveNote.textContent = "Session memory only"; cb(null); }
  }

  function loadProgress(cb){
    openDb(function(db){
      if(!db) return cb();
      try{
        var tx = db.transaction(STORE, "readonly");
        var r = tx.objectStore(STORE).get(data.lessonId);
        r.onsuccess = function(){
          if(r.result){
            state.answers = r.result.answers || {};
            state.completedChunks = r.result.completedChunks || {};
            state.reviewedTerms = r.result.reviewedTerms || {};
            state.bestScore = r.result.bestScore || 0;
          }
          cb();
        };
        r.onerror = function(){ cb(); };
      }catch(e){ cb(); }
    });
  }

  function persist(){
    updateHeaderScore();
    if(!dbRef) return;
    try{
      var tx = dbRef.transaction(STORE, "readwrite");
      tx.objectStore(STORE).put({
        lessonId: data.lessonId,
        answers: state.answers,
        completedChunks: state.completedChunks,
        reviewedTerms: state.reviewedTerms,
        bestScore: state.bestScore,
        updatedAt: new Date().toISOString()
      });
      saveNote.textContent = "Progress saved locally";
    }catch(e){ saveNote.textContent = "Session memory only"; }
  }

  function countCorrect(){
    var c = 0;
    for(var i=0;i<data.quiz.length;i++){
      var q = data.quiz[i];
      if(state.answers[q.id] === q.correctIndex) c++;
    }
    return c;
  }

  function updateHeaderScore(){
    var done = Object.keys(state.answers).length;
    if(data.quiz.length){
      scorePill.textContent = done ? ("Quiz: " + countCorrect() + "/" + data.quiz.length + " correct") : (data.quiz.length + " practice questions");
    }
  }

  function stopSpeech(){
    if(hasSpeech){ try{ window.speechSynthesis.cancel(); }catch(e){} }
    state.speaking = false;
  }

  function speakText(text){
    if(!hasSpeech){ announce("Read aloud is not available in this browser."); return; }
    stopSpeech();
    try{
      var u = new SpeechSynthesisUtterance(text);
      u.rate = parseFloat(rateEl.value || "0.95");
      u.onstart = function(){ state.speaking = true; };
      u.onend = function(){ state.speaking = false; };
      u.onerror = function(){ state.speaking = false; };
      window.speechSynthesis.speak(u);
      announce("Reading aloud.");
    }catch(e){}
  }

  function togglePause(){
    if(!hasSpeech) return;
    try{
      if(window.speechSynthesis.paused){ window.speechSynthesis.resume(); announce("Resumed audio."); }
      else if(window.speechSynthesis.speaking){ window.speechSynthesis.pause(); announce("Paused audio."); }
    }catch(e){}
  }

  function currentReadableText(){
    if(state.step === "overview") return data.title + ". " + (data.summary || "");
    if(state.step === "read" && data.chunks[state.chunkIdx]){
      var ch = data.chunks[state.chunkIdx];
      return ch.heading + ". " + ch.body;
    }
    if(state.step === "vocab"){
      return data.vocabulary.map(function(v){ return v.term + ": " + v.definition; }).join(". ");
    }
    if(state.step === "quiz"){
      var list = activeQuizIndices();
      var qi = list[state.quizIdx];
      if(qi === undefined) return "Quiz summary.";
      var q = data.quiz[qi];
      return "Question " + (qi+1) + ". " + q.question + ". " + q.options.map(function(o, i){ return "Option " + (i+1) + ": " + o; }).join(". ");
    }
    return data.title;
  }

  function activeQuizIndices(){
    if(state.retryQueue) return state.retryQueue;
    var arr = [];
    for(var i=0;i<data.quiz.length;i++) arr.push(i);
    return arr;
  }

  function setStep(next){
    stopSpeech();
    state.step = next;
    if(next === "read" && data.chunks[state.chunkIdx]){
      state.completedChunks[data.chunks[state.chunkIdx].id] = true;
      persist();
    }
    stepBtns.forEach(function(b){
      if(b.getAttribute("data-step") === next) b.setAttribute("aria-current","step");
      else b.removeAttribute("aria-current");
    });
    var labels = { overview: "Overview", read: "Reading", vocab: "Vocabulary", quiz: "Practice Quiz" };
    document.title = data.title + " — " + (labels[next] || "Lesson");
    render();
    mainEl.focus();
  }

  function renderOverview(){
    var doneChunks = Object.keys(state.completedChunks).length;
    var answered = Object.keys(state.answers).length;
    var html = '<section class="card">';
    html += '<h2>Start Here</h2>';
    if(data.summary){
      html += '<div class="summary-box"><strong>Lesson Summary</strong>' + esc(data.summary) + '</div>';
    }
    html += '<p style="margin:.75rem 0;color:var(--ink2);font-size:.94rem">This lesson runs completely offline in your browser. There are no timers and you can repeat any section as many times as you like.</p>';
    html += '<div class="meta" style="margin:1rem 0"><span>' + data.chunks.length + ' reading sections (' + doneChunks + ' visited)</span><span aria-hidden="true">·</span><span>' + data.vocabulary.length + ' key terms</span><span aria-hidden="true">·</span><span>' + data.quiz.length + ' quiz questions (' + answered + ' answered)</span></div>';
    html += '<div class="actions" style="margin-top:1.1rem">';
    html += '<button type="button" class="btn btn-primary" id="start-read-btn">' + (doneChunks ? 'Continue Reading' : 'Begin Reading') + '</button>';
    html += '<button type="button" class="btn" id="listen-btn">Read Summary Aloud (R)</button>';
    html += '</div></section>';
    mainEl.innerHTML = html;
    document.getElementById("start-read-btn").onclick = function(){ setStep("read"); };
    document.getElementById("listen-btn").onclick = function(){ speakText(currentReadableText()); };
  }

  function renderRead(){
    var total = data.chunks.length;
    if(!total){ mainEl.innerHTML = '<section class="card"><p>No reading sections included.</p></section>'; return; }
    var ch = data.chunks[state.chunkIdx];
    state.completedChunks[ch.id] = true;
    var pct = Math.round(((state.chunkIdx + 1) / total) * 100);
    var html = '<section class="card">';
    html += '<div class="meta" style="justify-content:space-between"><span>Section ' + (state.chunkIdx + 1) + ' of ' + total + '</span><span>' + pct + '%</span></div>';
    html += '<div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<h2>' + esc(ch.heading) + '</h2>';
    html += '<p class="read-body">' + esc(ch.body) + '</p>';
    html += '<div class="actions" style="margin-top:1.1rem">';
    html += '<button type="button" class="btn" id="listen-btn">Listen Aloud (R)</button>';
    html += '<button type="button" class="btn" id="pause-btn">Pause / Resume (Space)</button>';
    html += '</div>';
    html += '<div class="row">';
    html += '<button type="button" class="btn" id="prev-btn"' + (state.chunkIdx === 0 ? ' disabled' : '') + '>Previous (P)</button>';
    if(state.chunkIdx < total - 1){
      html += '<button type="button" class="btn btn-primary" id="next-btn">Next Section (N)</button>';
    } else {
      html += '<button type="button" class="btn btn-primary" id="next-btn">' + (data.vocabulary.length ? 'Go to Vocabulary' : 'Go to Practice Quiz') + '</button>';
    }
    html += '</div></section>';
    mainEl.innerHTML = html;
    persist();
    document.getElementById("listen-btn").onclick = function(){ speakText(currentReadableText()); };
    document.getElementById("pause-btn").onclick = togglePause;
    document.getElementById("prev-btn").onclick = function(){ if(state.chunkIdx > 0){ stopSpeech(); state.chunkIdx--; renderRead(); } };
    document.getElementById("next-btn").onclick = function(){
      if(state.chunkIdx < total - 1){ stopSpeech(); state.chunkIdx++; renderRead(); }
      else { setStep(data.vocabulary.length ? "vocab" : "quiz"); }
    };
  }

  function renderVocab(){
    if(!data.vocabulary.length){ mainEl.innerHTML = '<section class="card"><p>No vocabulary cards in this lesson.</p><button class="btn btn-primary" id="go-q">Go to Practice Quiz</button></section>'; document.getElementById("go-q").onclick = function(){ setStep("quiz"); }; return; }
    var html = '<section class="card"><h2>Key Vocabulary</h2><p class="hint" style="margin:0 0 1rem">Select a term to reveal its plain-language definition. Use Listen to hear it spoken.</p><div class="vocab-list">';
    data.vocabulary.forEach(function(v, idx){
      var open = !!state.revealed[v.id];
      html += '<div class="vcard"><div class="vhead"><span class="vterm">' + esc(v.term) + '</span><div class="actions"><button type="button" class="btn" style="min-height:38px;padding:.3rem .7rem;font-size:.8rem" data-vspeak="' + idx + '">Listen</button><button type="button" class="btn" style="min-height:38px;padding:.3rem .7rem;font-size:.8rem" data-vtoggle="' + esc(v.id) + '" aria-expanded="' + open + '">' + (open ? 'Hide' : 'Show Definition') + '</button></div></div>';
      if(open) html += '<p style="margin:.65rem 0 0;color:var(--ink)">' + esc(v.definition) + '</p>';
      html += '</div>';
    });
    html += '</div><div class="row"><button type="button" class="btn" id="back-read">Back to Reading</button><button type="button" class="btn btn-primary" id="to-quiz">Start Practice Quiz</button></div></section>';
    mainEl.innerHTML = html;
    mainEl.querySelectorAll("[data-vtoggle]").forEach(function(b){
      b.onclick = function(){
        var id = b.getAttribute("data-vtoggle");
        state.revealed[id] = !state.revealed[id];
        state.reviewedTerms[id] = true;
        persist();
        renderVocab();
      };
    });
    mainEl.querySelectorAll("[data-vspeak]").forEach(function(b){
      b.onclick = function(){
        var item = data.vocabulary[parseInt(b.getAttribute("data-vspeak"),10)];
        if(item) speakText(item.term + ". " + item.definition);
      };
    });
    document.getElementById("back-read").onclick = function(){ setStep("read"); };
    document.getElementById("to-quiz").onclick = function(){ setStep("quiz"); };
  }

  function renderQuiz(){
    var totalAll = data.quiz.length;
    if(!totalAll){ mainEl.innerHTML = '<section class="card"><p>No quiz questions included.</p></section>'; return; }
    var indices = activeQuizIndices();
    if(state.quizIdx >= indices.length){
      var correct = countCorrect();
      if(correct > state.bestScore) state.bestScore = correct;
      persist();
      var missed = [];
      for(var i=0;i<totalAll;i++){ if(state.answers[data.quiz[i].id] !== data.quiz[i].correctIndex) missed.push(i); }
      var sumHtml = '<section class="card"><h2>Quiz Complete</h2>';
      sumHtml += '<div class="summary-box"><strong>Your Result</strong>You answered ' + correct + ' out of ' + totalAll + ' questions correctly. Best saved score on this device: ' + state.bestScore + '/' + totalAll + '.</div>';
      sumHtml += '<p style="color:var(--ink2);font-size:.94rem">Scores stay strictly on this device. No grades are uploaded anywhere.</p>';
      sumHtml += '<div class="actions" style="margin-top:1.1rem">';
      if(missed.length){
        sumHtml += '<button type="button" class="btn btn-primary" id="retry-missed">Retry ' + missed.length + ' Missed Question' + (missed.length===1?'':'s') + '</button>';
      }
      sumHtml += '<button type="button" class="btn" id="restart-all">Practice All Again</button>';
      sumHtml += '<button type="button" class="btn" id="back-ov">Return to Overview</button>';
      sumHtml += '</div></section>';
      mainEl.innerHTML = sumHtml;
      if(missed.length){
        document.getElementById("retry-missed").onclick = function(){
          missed.forEach(function(mi){ delete state.answers[data.quiz[mi].id]; });
          state.retryQueue = missed;
          state.quizIdx = 0;
          persist();
          renderQuiz();
        };
      }
      document.getElementById("restart-all").onclick = function(){
        state.answers = {};
        state.retryQueue = null;
        state.quizIdx = 0;
        persist();
        renderQuiz();
      };
      document.getElementById("back-ov").onclick = function(){ setStep("overview"); };
      return;
    }

    var qIndex = indices[state.quizIdx];
    var q = data.quiz[qIndex];
    var chosen = state.answers[q.id];
    var hasAns = chosen !== undefined;
    var pct = Math.round(((state.quizIdx + 1) / indices.length) * 100);
    var html = '<section class="card">';
    html += '<div class="meta" style="justify-content:space-between"><span>Question ' + (qIndex + 1) + ' of ' + totalAll + '</span><span>No time limit</span></div>';
    html += '<div class="progress-track" aria-hidden="true"><div class="progress-fill" style="width:' + pct + '%"></div></div>';
    html += '<h2>' + esc(q.question) + '</h2>';
    html += '<div style="margin-top:1rem">';
    q.options.forEach(function(opt, oi){
      var cls = "opt";
      var prefix = String(oi + 1);
      var tag = "";
      if(hasAns){
        if(oi === q.correctIndex){ cls += " correct"; tag = " (Correct answer)"; }
        else if(oi === chosen){ cls += " wrong"; tag = " (Your choice)"; }
      }
      html += '<button type="button" class="' + cls + '" data-ans="' + oi + '"><span class="key">' + prefix + '</span><span>' + esc(opt) + (tag ? ' <span>' + tag + '</span>' : '') + '</span></button>';
    });
    html += '</div>';
    if(hasAns){
      var isRight = chosen === q.correctIndex;
      html += '<div class="feedback ' + (isRight ? 'ok' : 'warn') + '" role="status"><strong>' + (isRight ? 'Correct.' : 'Not quite — try remembering this:') + '</strong> ' + esc(q.explanation) + '</div>';
    }
    html += '<div class="actions" style="margin-top:1rem"><button type="button" class="btn" id="listen-btn">Read Question (R)</button>';
    if(RecCtor){
      html += '<button type="button" class="btn" id="voice-btn">Voice Answer (On-Device)</button>';
    }
    html += '</div>';
    if(state.voiceMsg){ html += '<p class="hint" role="status">' + esc(state.voiceMsg) + '</p>'; }
    html += '<div class="row">';
    html += '<button type="button" class="btn" id="prev-q"' + (state.quizIdx === 0 ? ' disabled' : '') + '>Previous</button>';
    html += '<button type="button" class="btn btn-primary" id="next-q"' + (!hasAns ? ' disabled' : '') + '>' + (state.quizIdx < indices.length - 1 ? 'Next Question' : 'View Summary') + '</button>';
    html += '</div></section>';
    mainEl.innerHTML = html;

    mainEl.querySelectorAll("[data-ans]").forEach(function(b){
      b.onclick = function(){
        var idx = parseInt(b.getAttribute("data-ans"), 10);
        selectAnswer(idx);
      };
    });
    document.getElementById("listen-btn").onclick = function(){ speakText(currentReadableText()); };
    var vbtn = document.getElementById("voice-btn");
    if(vbtn){
      vbtn.onclick = function(){
        try{
          var rec = new RecCtor();
          rec.lang = "en-US";
          rec.interimResults = false;
          rec.maxAlternatives = 1;
          rec.processLocally = true;
          state.voiceMsg = "Listening locally for 1, 2, 3, or 4…";
          renderQuiz();
          rec.onresult = function(ev){
            var spoken = (ev.results[0] && ev.results[0][0] ? ev.results[0][0].transcript : "").toLowerCase();
            var match = spoken.match(/\b([1-4]|one|two|three|four|a|b|c|d)\b/);
            var map = {"1":0,"one":0,"a":0,"2":1,"two":1,"b":1,"3":2,"three":2,"c":2,"4":3,"four":3,"d":3};
            if(match && map[match[1]] !== undefined){
              state.voiceMsg = 'Heard "' + spoken + '". Selected option ' + (map[match[1]]+1) + '.';
              selectAnswer(map[match[1]]);
            } else {
              state.voiceMsg = 'Heard "' + spoken + '". Say 1, 2, 3, or 4 to pick an answer.';
              renderQuiz();
            }
          };
          rec.onerror = function(e){
            state.voiceMsg = e.error === "service-not-allowed"
              ? "On-device speech pack not installed on this browser. Use keys 1–4 or tap an option."
              : "Voice input unavailable (" + e.error + "). Use keys 1–4 or tap an option.";
            renderQuiz();
          };
          rec.start();
        }catch(e){
          state.voiceMsg = "On-device voice input is not available on this device.";
          renderQuiz();
        }
      };
    }
    document.getElementById("prev-q").onclick = function(){ if(state.quizIdx > 0){ stopSpeech(); state.voiceMsg=""; state.quizIdx--; renderQuiz(); } };
    document.getElementById("next-q").onclick = function(){ stopSpeech(); state.voiceMsg=""; state.quizIdx++; renderQuiz(); };
  }

  function selectAnswer(optIdx){
    var indices = activeQuizIndices();
    var q = data.quiz[indices[state.quizIdx]];
    if(!q) return;
    state.answers[q.id] = optIdx;
    persist();
    var ok = optIdx === q.correctIndex;
    announce((ok ? "Correct. " : "Not quite. ") + q.explanation);
    renderQuiz();
  }

  function render(){
    if(state.step === "overview") renderOverview();
    else if(state.step === "read") renderRead();
    else if(state.step === "vocab") renderVocab();
    else renderQuiz();
  }

  stepBtns.forEach(function(b){
    b.onclick = function(){ setStep(b.getAttribute("data-step")); };
  });

  document.getElementById("print-btn").onclick = function(){ window.print(); };

  function bindToggleGroup(attr, htmlAttr){
    var btns = document.querySelectorAll("[" + attr + "]");
    btns.forEach(function(b){
      b.onclick = function(){
        var val = b.getAttribute(attr);
        document.documentElement.setAttribute(htmlAttr, val);
        btns.forEach(function(x){ x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
      };
    });
  }
  bindToggleGroup("data-theme-set", "data-theme");
  bindToggleGroup("data-size-set", "data-size");
  bindToggleGroup("data-space-set", "data-space");

  document.addEventListener("keydown", function(e){
    var tag = (e.target && e.target.tagName) ? e.target.tagName.toLowerCase() : "";
    if(tag === "input" || tag === "textarea" || tag === "select") return;
    var k = e.key.toLowerCase();
    if(k === "r"){ e.preventDefault(); speakText(currentReadableText()); return; }
    if(e.code === "Space" && state.speaking){ e.preventDefault(); togglePause(); return; }
    if(state.step === "quiz" && (k === "1" || k === "2" || k === "3" || k === "4")){
      e.preventDefault(); selectAnswer(parseInt(k,10)-1); return;
    }
    if(k === "arrowright" || k === "n"){
      if(state.step === "read" && state.chunkIdx < data.chunks.length - 1){ e.preventDefault(); state.chunkIdx++; renderRead(); }
      else if(state.step === "quiz"){
        var indices = activeQuizIndices();
        if(state.quizIdx < indices.length - 1 && state.answers[data.quiz[indices[state.quizIdx]].id] !== undefined){ e.preventDefault(); state.quizIdx++; renderQuiz(); }
      }
    }
    if(k === "arrowleft" || k === "p"){
      if(state.step === "read" && state.chunkIdx > 0){ e.preventDefault(); state.chunkIdx--; renderRead(); }
      else if(state.step === "quiz" && state.quizIdx > 0){ e.preventDefault(); state.quizIdx--; renderQuiz(); }
    }
  });

  document.documentElement.setAttribute("data-theme","paper");
  document.documentElement.setAttribute("data-size","normal");
  document.documentElement.setAttribute("data-space","relaxed");

  loadProgress(function(){
    updateHeaderScore();
    render();
  });
})();
</script>
</body>
</html>`;

  const bytes = new TextEncoder().encode(html).length;

  return {
    html,
    bytes,
    filename,
    externalRequests: 0,
    withinBudget: bytes <= BYTE_BUDGET,
  };
}

export function downloadCompiledLesson(compiled: CompiledLessonResult): void {
  const blob = new Blob([compiled.html], { type: 'text/html;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = compiled.filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
