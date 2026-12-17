# KlarRead

**Inclusive AI Study Reader, Focus Companion, and Learning Self-Measurement Hub**

> **Code for Humanity (Devpost)** — Education + Web + Machine Learning/AI

- **Live Demo:** `[Live Demo URL]`
- **Demo Video:** `[Demo Video URL (<= 3 min)]`
- **Software Requirements Specification (SRS):** [docs/SKPL-KlarRead.md](docs/SKPL-KlarRead.md)

---

## Overview & Impact

Dense academic PDFs, textbook chapters, and lecture notes create avoidable barriers for students with dyslexia, ADHD, low vision, and auditory learning preferences, as well as independent learners without access to private tutors. The result is **learning waste**—hours spent passively rereading inaccessible text without verifying true comprehension.

**KlarRead** transforms raw study materials into a calm, client-side **Inclusive Learning Workspace** with no mandatory login or installation:
- **Left Pane (Adaptive Reading Canvas):** Plain-language (ELI5) explanations, key takeaways, clickable inline glossary definitions, dyslexia-friendly typography, a GPU-accelerated Reading Ruler, Bionic Reading, 5 WCAG 2.1 AA reading themes, and synchronized `en-US` Text-to-Speech.
- **Right Pane (Active Recall Studio):** Auto-graded comprehension quizzes, spaced-repetition flashcards, and a Feynman Voice Check that scores plain-language recall.
- **Self-Measurement Hub:** Browser-local telemetry tracking materials simplified, average quiz score, active focus duration, flashcards reviewed, Feynman checks, and automatic **Weak-Topic Alerts**.

### 5-Second Judge Experience (Resilient Demo Mode)
KlarRead ships with **Demo Mode** enabled by default and three pre-structured English academic samples (`Computer Science`, `Biology`, `Law & Society`). Evaluators can click any sample card and press **Simplify & Generate Study Pack** immediately without configuring an API key or backend.

---

## Feature Traceability Matrix (`FR-01` – `FR-13`)

| Req ID | Feature | Implementation |
| :--- | :--- | :--- |
| **FR-01** | One-click text paste, `.txt` upload, and lazy-loaded client-side `.pdf` extraction | `src/components/InputHub.jsx`, `src/utils/pdfExtractor.js` |
| **FR-02** | Structured JSON Gemini API transformation (Summary, ELI5, Glossary, Quiz, Flashcards) | `src/services/geminiService.js`, `netlify/functions/gemini.mjs` |
| **FR-03** | Instant Accessibility Toolbar (Sans/Dyslexic fonts, size, line-height, spacing, 5 themes) | `src/components/AccessibilityBar.jsx`, `src/hooks/useReadingPrefs.js` |
| **FR-04** | Reading Ruler / Spotlight overlay (`requestAnimationFrame` + `ArrowUp`/`ArrowDown`) | `src/components/ReadingRuler.jsx` |
| **FR-05** | Toggleable Bionic Reading fixation prefixes | `src/utils/bionicText.js` |
| **FR-06** | Inline Smart Glossary with underlined triggers and accessible definition popover | `src/components/GlossaryPopover.jsx` |
| **FR-07** | Synchronized `en-US` Text-to-Speech (`0.75x–1.5x`) with sentence & word highlighting | `src/components/AudioPlayerBar.jsx`, `src/utils/sentenceSplitter.js` |
| **FR-08** | Interactive Auto-Quiz with instant grading, rationale, and score summary | `src/components/QuizPanel.jsx` |
| **FR-09** | Adaptive Flip Flashcards with `Again` / `Hard` / `Easy` priority re-sorting | `src/components/FlashcardPanel.jsx`, `src/utils/spacedRepetition.js` |
| **FR-10** | Feynman Voice Check (`SpeechRecognition` + editable transcript + AI/local grading) | `src/components/FeynmanPanel.jsx`, `src/utils/feynmanEvaluator.js` |
| **FR-11** | Self-Measurement Analytics Dashboard & Weak-Topic Alert (`localStorage`) | `src/components/ProgressInsights.jsx`, `src/hooks/useStudyHistory.js` |
| **FR-12** | Integrated Focus Pomodoro Timer (`25:00` / `05:00`) & `Dim Distractions` mode | `src/components/Header.jsx`, `src/hooks/usePomodoro.js` |
| **FR-13** | Graceful fallback to curated & local study packs without API dependency | `src/services/geminiService.js`, `src/data/sampleMaterials.js` |

---

## Engineering & Algorithm Highlights

1. **Bionic Text Tokenizer (`O(n)`):** `tokenizeBionicText` splits Unicode word segments, whitespace, and punctuation in a single pass, computing `Math.ceil(word.length * 0.45)` per sub-segment (handling hyphenated compounds like `self-balancing` cleanly) and rendering React nodes rather than `dangerouslySetInnerHTML`, composing safely with Smart Glossary buttons and TTS `<mark>` highlights.
2. **Spaced-Repetition & Weak-Topic Ranking (`O(n log n)`):** `rateFlashcard` adjusts a `0–100` mastery score on `Again` / `Hard` / `Easy` ratings and `sortDeckByPriority` re-orders cards deterministically with `reviewCount` and `originalIndex` tie-breaking. `rankWeakTopics` aggregates completed quiz scores per category to surface the lowest-mastery topic first.
3. **Reading Ruler Coordinate Tracking (`O(1)`):** Throttles pointer tracking via `requestAnimationFrame` and updates `transform: translate3d(...)` directly on a DOM ref without React re-renders or layout thrashing, with `pointer-events: none` so text selection and glossary clicks remain unobstructed.
4. **On-Demand PDF Code-Splitting (`NFR-P-01`):** `pdfjs-dist` and its worker are dynamically imported only when a `.pdf` file is uploaded, keeping the initial entry bundle compact for fast First Contentful Paint.
5. **WCAG 2.1 AA Accessibility (`NFR-A-01`):** Scoped CSS variables target `>= 4.5:1` contrast across all 5 reading themes (`Studio White`, `Warm Cream`, `Soft Mint`, `Dark Slate`, `High Contrast`), alongside full keyboard navigation (`Tab`, `Enter`, `Space`, `Escape`, `ArrowUp`/`ArrowDown`), `:focus-visible` rings, and non-color-only status indicators.

---

## Tech Stack & Architecture

- **Frontend:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React
- **Document & Speech APIs:** `pdfjs-dist` (client-side PDF parsing), Web Speech API (`speechSynthesis` & `SpeechRecognition`), browser `localStorage` (`klarread_prefs`, `klarread_history`)
- **AI Integration:** Zero-dependency Netlify Function proxy (`netlify/functions/gemini.mjs`) calling Google Gemini (`gemini-3.5-flash-lite` default) via `x-goog-api-key` with `AbortController` timeouts, strict `responseSchema` JSON validation, and deterministic local fallbacks (plus optional direct local dev mode)

```text
netlify/
└── functions/
    └── gemini.mjs            # Zero-dependency serverless proxy for Gemini API calls
src/
├── components/
│   ├── AccessibilityBar.jsx    # Font, spacing, theme, Bionic, & Ruler controls
│   ├── AudioPlayerBar.jsx      # Synchronized en-US TTS transport & speed selector
│   ├── DualPaneWorkspace.jsx   # Split-pane reader + active recall studio
│   ├── FeynmanPanel.jsx        # Voice/text Feynman recall evaluator (FR-10)
│   ├── FlashcardPanel.jsx      # Spaced-repetition flip cards & queue inspector
│   ├── GlossaryPopover.jsx     # Accessible inline definition popover
│   ├── Header.jsx              # Editorial top bar, Pomodoro timer, & AI status badge
│   ├── InputHub.jsx            # Text/PDF ingestion & 3-discipline Sample Grid
│   ├── ProgressInsights.jsx    # Live KPIs, Weak-Topic Alert, & session ledger
│   ├── QuizPanel.jsx           # Auto-graded MCQs with rationale & Score Card
│   └── ReadingRuler.jsx        # GPU-accelerated spotlight overlay
├── data/
│   └── sampleMaterials.js      # Curated Computer Science, Biology, Law & Society packs
├── hooks/
│   ├── usePomodoro.js          # Focus/Break timer & unified focus-second logging
│   ├── useReadingPrefs.js      # Persistent reading preferences (klarread_prefs)
│   └── useStudyHistory.js      # Persistent study telemetry (klarread_history)
├── services/
│   └── geminiService.js        # Gemini REST client, schema validation, & fallbacks
└── utils/
    ├── bionicText.js           # O(n) Bionic tokenizer & React renderer
    ├── feynmanEvaluator.js     # Deterministic local Feynman heuristic evaluator
    ├── pdfExtractor.js         # Lazy-loaded client-side PDF extractor
    ├── sentenceSplitter.js     # Deterministic sentence indexer for TTS sync
    └── spacedRepetition.js     # O(n log n) deck & weak-topic ranking utilities
```

---

## Local Setup & Deployment

### Prerequisites
- Node.js `>= 22` and npm

### Run Locally
```bash
npm install
cp .env.example .env
npm run dev
```
Open `http://localhost:5173/` in your browser.

### Production Build & Netlify Deployment
```bash
npm run build
```
`netlify.toml` is preconfigured to build with `npm run build`, publish `dist/`, deploy `netlify/functions/gemini.mjs` (`directory = "netlify/functions"`), and route SPA paths cleanly to `/index.html`.

### Security Note on `GEMINI_API_KEY` & Public Hosting
KlarRead protects API credentials in production via a zero-dependency serverless proxy at `netlify/functions/gemini.mjs`:
- **Production (Netlify):** Set `GEMINI_API_KEY` (without the `VITE_` prefix) and optional `GEMINI_MODEL` in **Netlify Site Settings → Environment Variables**. Production builds (`import.meta.env.PROD`) route all Gemini requests through `/.netlify/functions/gemini` so your API key is never compiled into the public `dist/` bundle.
- **Public Demo Mode:** If `GEMINI_API_KEY` is unset, KlarRead runs in **Demo Mode** with curated samples and deterministic local evaluation (`evaluateFeynmanLocally`).
- **Local Development (`npm run dev`):** You may optionally set `VITE_GEMINI_API_KEY` in `.env.local` (ignored by `.gitignore` and stripped from `vite build`) for quick local testing without Netlify CLI, or use `netlify dev` to test the proxy locally. Never commit `.env` or `.env.local` files to version control.

---

## Screenshots

Place screenshots for Devpost submission in `docs/screenshots/`:
- `docs/screenshots/01-input-hub.png` — Editorial Input Hub & Sample Materials Grid
- `docs/screenshots/02-adaptive-reader.png` — Dual-Pane Workspace with Bionic Reading, Reading Ruler, & Smart Glossary
- `docs/screenshots/03-feynman-check.png` — Feynman Voice Check & Spaced-Repetition Flashcards
- `docs/screenshots/04-progress-insights.png` — Self-Measurement Analytics & Weak-Topic Alert

---

## Credits, Ethics & License

### Third-Party Credits & Acknowledgments

KlarRead builds upon the following open-source libraries, web fonts, browser APIs, and optional cloud services, each governed by its own license or terms of service:

- **Core Stack & Utilities:** React 19, Vite 8, Tailwind CSS v4 (`@tailwindcss/vite`), Lucide React, and `pdfjs-dist` (PDF.js).
- **Typography:** `Inter`, `Plus Jakarta Sans`, and `Atkinson Hyperlegible` (via Google Fonts), plus `OpenDyslexic` (loaded via CDN with `Atkinson Hyperlegible` and system sans-serif fallbacks).
- **Browser APIs:** Web Speech API (`window.speechSynthesis`), Speech Recognition API (`SpeechRecognition` / `webkitSpeechRecognition`), and `localStorage` for client-side persistence.
- **Optional AI Service:** Google Gemini API (`gemini-3.5-flash-lite` default via `netlify/functions/gemini.mjs`, configurable via `GEMINI_MODEL`).

*(Individual package license files can be reviewed in `node_modules` after running `npm install`.)*

### Ethics, Transparency & Responsible Use

- **Non-Medical Scope:** KlarRead is an educational study aid and accessibility workspace, not a medical or diagnostic tool for dyslexia, ADHD, or other learning conditions.
- **AI Transparency:** Live generation and Feynman grading use the Gemini API only when `VITE_GEMINI_API_KEY` is set, and the UI clearly labels `Live AI` versus `Demo Mode` / `Local Evaluation`; verify AI outputs against primary course materials. AI-assisted coding tooling (Antigravity IDE) also supported development alongside `docs/SKPL-KlarRead.md`, manual testing, and build verification.
- **Privacy:** No login, backend database, or analytics tracking is used. Preferences (`klarread_prefs`), study history (`klarread_history`), and `.txt`/`.pdf` parsing stay in the browser; text is sent to Gemini only when Live AI is explicitly triggered. *(Web fonts load from external CDNs with local fallbacks.)*
- **Security & IP:** `.gitignore` and `.env.example` keep local secrets out of Git. Bundled source code, docs, and sample passages (`Computer Science`, `Biology`, `Law & Society`) are original to this project; users are responsible for having rights to any external documents they upload.

### License

This project's original source code and documentation are released under the [MIT License](LICENSE). Third-party packages, fonts, and external APIs remain subject to their own respective licenses and terms of service.