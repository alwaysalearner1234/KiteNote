# Zero-Signal Lesson Packager

**Turn open educational material into a single, accessible HTML lesson under 100 KB that works anywhere — even with zero internet connection.**

Built for **AccessED Hacks** (anchored in the **Connect** and **Afford** doors, with **Interact** and **Understand** accessibility patterns built in).

---

## The Problem & Before/After

Learners on throttled mobile networks, metered data plans, or shared devices often lose access mid-lesson when a cloud learning page stalls on remote scripts, fonts, or API calls.

| | Before (Standard Cloud Worksheet) | After (Zero-Signal Exported Lesson) |
| --- | --- | --- |
| **File delivery** | Multi-megabyte page depending on live Wi-Fi or 4G | One self-contained `.html` file (`~37–38 KB`), shared once via Bluetooth, USB, or messaging app |
| **When signal drops** | Endless loading spinner; practice stops | Instant local load; reading, audio, and quiz continue working |
| **Accessibility** | Often mouse-heavy, dense, or tied to online media | Chunked reading, high-contrast/warm themes, text sizing, keyboard shortcuts, and browser read-aloud |
| **Data & privacy** | Accounts, tracking, or paywalls | Zero accounts, zero external requests, progress saved locally on the device |

---

## Core Features

### 1. Teacher Authoring Builder
- **Lesson details & OER attribution:** Title, subject/grade, file slug, short 1–2 sentence summary, and Creative Commons / open-source credit footer.
- **Chunked reading editor:** Repeatable lesson sections with reorder controls and live **COGA Objective 3** plain-language hints (word count, words per sentence, double-negative and complex-connector checks).
- **Vocabulary flashcards:** Term-and-definition pairs compiled into interactive audio study cards.
- **Practice quiz builder:** 4-option multiple-choice questions with radio selection for the correct answer and immediate, non-punitive explanations.
- **Pre-loaded synthetic samples:** One-click loaders for three permission-cleared CC BY 4.0 sample lessons (*Photosynthesis Basics*, *Fractions in Everyday Life*, and *Clean Water & Simple Sand Filtration*).
- **Local draft persistence:** Debounced auto-save and manual draft management via **IndexedDB** so educators keep their work across refreshes or power cuts.
- **Live package meter:** Displays the compiled filename, exact byte size against the 100 KB target, and a zero-external-requests check.

### 2. Student Offline Runner (Compiled Single-File Output)
Every exported `<lesson-slug>.html` file embeds its CSS, vanilla JavaScript runner, and escaped JSON payload with **zero external fonts, CDNs, or network requests**:
- **4-step learning loop:** Overview → Chunked Reading → Vocabulary Flashcards → Untimed Practice Quiz (with **Retry Missed Questions** summary).
- **Reader personalization (COGA Objective 8):** Paper, Warm, and High Contrast themes; `A` / `A+` / `A++` text sizing; Standard / Relaxed line spacing; and `0.8x` / `1.0x` / `1.2x` voice playback speed.
- **Browser-native audio:** Built-in `SpeechSynthesis` read-aloud with pause/resume, plus optional on-device `SpeechRecognition` (`processLocally = true`) inside the quiz as a progressive enhancement.
- **Low-ink print stylesheet (`@media print`):** Strips buttons and dark backgrounds automatically so any exported lesson doubles as a clean paper worksheet.
- **In-app sandboxed preview:** Test the actual compiled HTML file directly inside a sandboxed `<iframe>` before downloading.

### 3. Before & After Simulator & Accessibility Inspector
- **Signal-drop simulator:** Toggle between connected and airplane mode side by side to compare a stalling cloud worksheet against the running Zero-Signal lesson.
- **Schema & backup tools:** Inspect the live lesson JSON, export/import `.json` backups, check Service Worker & IndexedDB status, and clear saved student quiz scores.

---

## Verified Sample Output Sizes

All three built-in sample lessons compile well under the 100 KB budget with zero external requests and valid inline JavaScript:

| Exported File | Size | Budget (`<= 100 KB`) | External Requests |
| --- | --- | --- | --- |
| `photosynthesis-basics.html` | **37.82 KB** (38,724 B) | Pass | `0` |
| `fractions-everyday-life.html` | **36.80 KB** (37,682 B) | Pass | `0` |
| `clean-water-filtration.html` | **36.90 KB** (37,785 B) | Pass | `0` |

---

## Keyboard Shortcuts (Student Runner)

| Key | Action |
| --- | --- |
| `Tab` / `Shift+Tab` | Move sequentially through controls and options |
| `1`, `2`, `3`, `4` | Select quiz answer option A, B, C, or D directly |
| `R` | Read or repeat the active summary, reading chunk, or quiz question aloud |
| `Space` | Pause or resume active speech playback (outside text inputs) |
| `←` / `→` or `P` / `N` | Navigate between reading sections and quiz questions |

---

## Architecture (Two-Tier Offline-First)

1. **Tier 1 — Standalone Single-File HTML Compiler (`src/lib/lessonCompiler.ts`)**
   - Escapes all HTML-interpolated text and safely serializes JSON inside `<script type="application/json">` to prevent script breakout or XSS.
   - Works anywhere over `file://` or local HTTP with no build step or server required for learners.
   - Uses local system font stacks and inline CSS/JS so zero bytes are fetched from the internet.
2. **Tier 2 — Installable PWA Shell (`public/sw.js` & `public/manifest.webmanifest`)**
   - Native Service Worker handling `install`, `activate` (old-cache cleanup), and cache-first `fetch` for the authoring studio.
   - Complete Web App Manifest with `192x192`, `512x512`, maskable `512x512`, and iOS `apple-touch-icon.png` assets, plus an in-app install prompt (`PWAInstallButton`).
   - Asynchronous **IndexedDB** storage (`src/lib/indexedDb.ts`) with automatic fallback to in-memory state when a browser restricts storage on `file://` origins.

---

## Quick Start

```bash
# 1. Install dependencies
npm install

# 2. Start the development server
npm run dev

# 3. Type-check
npm run lint

# 4. Build for production
npm run build

# 5. Preview the production build locally
npm run preview
```

### No API Keys Required
The application runs completely client-side using zero-cost, browser-native web APIs. No backend server, database, or external API key is needed to build, preview, or export offline lessons.

---

## How to Test in Airplane Mode

1. Open the app and pick a sample lesson (for example, *Photosynthesis Basics*) or create your own.
2. Click **Export HTML** to download `photosynthesis-basics.html`.
3. Turn off Wi-Fi / enable Airplane Mode on your desktop or phone.
4. Open the downloaded `.html` file directly in any modern browser.
5. Verify that reading sections, vocabulary flashcards, `R` read-aloud, keyboard shortcuts (`1–4`, `←`/`→`, `P`/`N`), theme toggles, and print preview all work with zero network activity.

---

## Lesson Package JSON Schema (`v1.0`)

```json
{
  "schemaVersion": "1.0",
  "lessonId": "photosynthesis-basics",
  "title": "Photosynthesis Basics: How Plants Make Food",
  "subject": "Biology · Grades 7–9",
  "summary": "Short 1–2 sentence overview (COGA 4.4.8).",
  "attribution": "Source title, author, and Creative Commons license.",
  "chunks": [
    { "id": "photo-1", "heading": "What Plants Need", "body": "Plain-language section text." }
  ],
  "vocabulary": [
    { "id": "v-photo-1", "term": "Chlorophyll", "definition": "Green pigment that catches sunlight." }
  ],
  "quiz": [
    {
      "id": "q-photo-1",
      "question": "Which three ingredients does a plant need for photosynthesis?",
      "options": ["Sunlight, water, and carbon dioxide", "Sand, salt, and wind", "Oxygen, sugar, and rocks", "Soil, rain, and moonlight"],
      "correctIndex": 0,
      "explanation": "Short literal feedback shown immediately after answering."
    }
  ],
  "createdAt": "2026-12-19T08:00:00.000Z"
}
```

---

## Project Structure

```text
├── index.html                        # Entry HTML, meta tags, manifest, and icon links
├── metadata.json                     # App metadata
├── package.json                      # Scripts and dependencies (React 19, Vite 8, Tailwind 4)
├── public/
│   ├── icon.svg                      # Vector app icon
│   ├── manifest.webmanifest          # PWA manifest (any + maskable icons)
│   ├── apple-touch-icon.png          # iOS Safari home-screen icon (180x180)
│   ├── pwa-192x192.png               # Standard icon (192x192)
│   ├── pwa-512x512.png               # Standard icon (512x512)
│   ├── pwa-maskable-512x512.png      # Maskable icon with safe-zone padding (512x512)
│   └── sw.js                         # Offline-first Service Worker
└── src/
    ├── App.tsx                       # App shell, navigation, auto-save, and toast notifications
    ├── index.css                     # Tailwind v4 theme tokens, focus rings, print rules
    ├── main.tsx                      # React entry point
    ├── types/
    │   └── lesson.ts                 # Shared TypeScript schema definitions
    ├── data/
    │   └── sampleLessons.ts          # 3 synthetic OER samples + blank lesson factory
    ├── lib/
    │   ├── indexedDb.ts              # Async IndexedDB persistence with memory fallback
    │   ├── lessonCompiler.ts         # Self-contained HTML export compiler + XSS escaping
    │   ├── pwa.ts                    # SW registration, install prompt & online hooks
    │   ├── readability.ts            # COGA plain-language & chunk-length analyzer
    │   └── speech.ts                 # Web Speech Synthesis & optional local Recognition helpers
    └── components/
        ├── BuilderView.tsx           # Teacher authoring desk & live package summary rail
        ├── StudentRunnerView.tsx     # Interactive runner preview + sandboxed HTML iframe view
        ├── BeforeAfterView.tsx       # Signal-drop comparison & honest trade-offs
        ├── AccessibilityView.tsx     # Shortcuts, WCAG/COGA notes, JSON import/export & credits
        └── PWAInstallButton.tsx      # Chromium install prompt & iOS guide modal
```

---

## Honest Trade-Offs & Limitations

- **No real-time teacher analytics:** Student scores stay locally on the learner's device while offline; nothing is uploaded to a central dashboard.
- **Static exports require re-sharing to update:** Editing a lesson in the builder creates a new `.html` file; students need the updated file to see revisions.
- **Browser-dependent voice input:** Standard read-aloud (`SpeechSynthesis`) works broadly offline using system voices, while optional on-device `SpeechRecognition` (`processLocally = true`) requires a one-time browser language pack download and degrades gracefully when unavailable.
- **`file://` storage restrictions:** Some mobile browsers limit IndexedDB on local `file://` URLs; the runner detects this and falls back cleanly to in-memory session state.

---

## Data Safety, Standards & Credits

- **Synthetic data only:** All bundled sample lessons are strictly synthetic, permission-cleared open educational examples (CC BY 4.0). No real student records, accounts, or grades are collected or stored.
- **Accessibility & web standards referenced:**
  - W3C WCAG 2.1 (2.4.2 Page Titled, 2.4.3 Focus Order, 2.4.4 Link Purpose, visible focus, high contrast, semantic landmarks, `aria-live="polite"` feedback).
  - W3C COGA (*Making Content Usable for People with Cognitive and Learning Disabilities*) — Objective 3 clear-language and short-chunk patterns, summaries (4.4.8), untimed steps (4.5.9), literal feedback (4.5.5), and personalization (Objective 8).
  - MDN Web Docs — Service Workers, IndexedDB API, and Web Speech API.
- **Open-source libraries:** React, Vite, Tailwind CSS, TypeScript, and Lucide icons.
- **License:** Sample lesson content is provided under **CC BY 4.0**. Source code license can be added by the repository owner before publishing.
