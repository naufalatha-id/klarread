# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## WEB PLATFORM: KlarRead
*Inclusive AI Study Reader, Focus Companion & Learning Self-Measurement Hub*

| Document Attribute | Official Specification |
| :--- | :--- |
| **Document ID** | `SRS-KLR-2026-001` |
| **Document Version** | `2.4 (Clean SPA URL Routing)` |
| **Reference Standards** | ISO/IEC/IEEE 29148:2011 & IEEE Std 830-1998 |
| **Target Competition** | Code for Humanity — Devpost (Global Online Hackathon) |
| **Hackathon Track** | Education + Web + Machine Learning/AI |
| **Academic Alignment** | Software Requirements Analysis & Design (AKPPL) & Algorithm Implementation |
| **Role & Deadline** | Solo Developer \| Submission Deadline: **January 15, 2027, 19:00 WIB** |
| **Live Deployment** | `https://klarread.me` |
| **Included Models** | Formal Requirements (FR/NFR), Use Case Diagram, Activity Diagram, RTM, & IEEE Checklist |

---

## 1. Introduction

### 1.1 Document Purpose
This Software Requirements Specification (SRS) defines the functional requirements, non-functional quality attributes, UML interaction architecture, and post-deployment refinements for the **KlarRead** web platform. It serves as the single source of truth throughout development, public GitHub repository documentation, and verifiable evidence of software engineering planning.

### 1.2 Product Scope
**KlarRead** is an inclusive web application that transforms dense learning materials (PDFs, articles, or lecture notes) into a **Specialized Inclusive Learning Workspace**. It is tailored for learners facing reading or focus barriers (dyslexia, ADHD, low-vision, slow learners, and auditory learners) while directly addressing **self-measurement** and **reducing learning waste** (eliminating study hours lost to inaccessible, overly complex texts).

* **In-Scope (Release v1.0 — Post-Deployment Refinement):**
  * **Client-Side Web App (React + Vite + Tailwind CSS):** Runs in the browser with zero installation or mandatory login, using native Browser History API clean SPA routes (`/`, `/workspace`, `/progress`, `popstate`, dynamic `document.title`, graceful `/workspace` refresh fallback to `/` via `vercel.json` rewrites), paired with a calm 3-step overview strip in the Input Hub and a minimal editorial footer (`Footer.jsx`).
  * **Dual-Pane Smart Workspace:** Left pane for adaptive reading (plain language, *Reading Ruler* on `>= 768px` viewports, script-aware *Bionic Reading*, *Dyslexia Mode*, inline glossary) and right pane for active recall (*Auto-Quiz*, *Adaptive Flashcards*, *Feynman Voice Check*).
  * **Opt-In Multilingual Support (7 Languages):** English (`en`, default), Bahasa Indonesia (`id`), Français (`fr`), Español (`es`), العربية (`ar` with RTL study content), Русский (`ru`), and 中文 (`zh`), paired with zero-cost local language detection (`detectLanguageLocally`) and automatic English lock when running in Demo Mode.
  * **Audio & Speech Integration:** Synchronized *Text-to-Speech* powered by the native `Web Speech API` (`bcp47`-synced) and oral comprehension verification (*Speech-to-Text*).
  * **Self-Measurement & Analytics Hub:** Tracks focus time, topic mastery, flashcards reviewed, Feynman checks, and weak-topic alerts stored locally in `localStorage`.
  * **Serverless AI Proxy & Fallback:** Production AI requests route through a zero-dependency Vercel Serverless Function (`api/gemini.js`) calling the **Gemini API** (`gemini-3.5-flash-lite` default), paired with deterministic local *Demo Mode* and *Local Evaluation* fallbacks.
* **Out-of-Scope (Deferred to v2.0):**
  * Centralized user authentication (cloud login/register) and external backend databases.
  * Real-time multi-user classroom collaboration.
  * Server-side OCR processing for complex handwritten or scanned image-only documents.

### 1.3 User Classes and Characteristics
| User Class | Profile & Characteristics | Primary Needs in KlarRead |
| :--- | :--- | :--- |
| **Inclusive Learners** *(Dyslexia, ADHD, Low-Vision)* | Students aged 15–25 who experience visual fatigue from dense walls of text and require high visual/audio customization. | Dyslexia-friendly fonts, generous line spacing, desktop/tablet *Reading Ruler* (`>= 768px`), script-aware *Bionic Reading*, calm themes, and synchronized TTS. |
| **Independent / *Underserved Learners*** | Students with limited access to private tutors studying from dense academic PDFs and lecture slides across multiple languages. | Instant plain-language simplification (*ELI5*), click-to-define inline glossary, opt-in multilingual output (7 languages), auto-graded quizzes, and *Feynman Mode*. |
| **Auditory Learners** | Learners who retain information far more effectively through listening rather than passive visual reading. | Variable-speed voice reader (`0.75x`–`1.5x`) synced to `bcp47` with real-time sentence/word highlighting (*karaoke highlight*). |

### 1.4 Definitions, Acronyms, and Abbreviations
* **SRS / SKPL:** Software Requirements Specification.
* **Bionic Reading:** A typography technique that bolds the initial characters of each word (`Math.ceil(word.length * 0.45)`) to guide eye fixation and sustain reading momentum (skipped on Arabic/Chinese scripts).
* **ELI5 (*Explain Like I'm 5*):** Simplifying complex academic concepts into everyday language with concrete analogies.
* **SM-2 (SuperMemo 2):** A lightweight spaced repetition algorithm that prioritizes flashcard reviews based on self-rated difficulty.
* **RTM:** Requirements Traceability Matrix linking requirements bidirectionally to UML artifacts and QA test cases.

---

## 2. Overall System Description and Constraints

### 2.1 System Boundary
All accessibility UI manipulations, reading ruler tracking (`>= 768px`), `.txt`/`.pdf` client-side text extraction (`pdfjs-dist`), local language detection (`detectLanguageLocally`), local Feynman heuristic evaluation (`evaluateFeynmanLocally`), learning progress persistence (`localStorage`), and *Text-to-Speech* / *Speech-to-Text* execute entirely on the client side (*browser*). In production, live AI simplification and Feynman grading route through the zero-dependency Vercel Serverless Function (`api/gemini.js`) to the external **Gemini API**, keeping `GEMINI_API_KEY` strictly server-side and out of the public `dist/` bundle.

### 2.2 Operational Assumptions and Technical Dependencies
* **A-01 (Device & Browser):** Users access KlarRead via modern browsers (Chrome, Edge, Safari, Firefox) on desktop, tablet, or mobile devices supporting the `Web Speech API` (`SpeechRecognition` availability varies by browser, with an editable text fallback always available).
* **A-02 (Connectivity):** Standard internet connectivity is required for live AI transformation; all accessibility reading tools, Demo Mode samples, and local history remain functional *offline* once loaded.
* **D-01 (Gemini API via Serverless Proxy):** Live content simplification and Feynman evaluation depend on `GEMINI_API_KEY` configured on Vercel (default model `gemini-3.5-flash-lite`; `VITE_GEMINI_API_KEY` is optional solely for local `npm run dev` and stripped from production builds).
* **D-02 (Web Speech API):** Available TTS voices depend on the user's operating system voice packs; when a target `bcp47` voice is absent, KlarRead displays a calm inline notice and falls back to the browser default voice.

---

## 3. Functional Requirements

### 3.1 Transformation & Inclusive Reading Workspace Module
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-01** | The system shall allow users to paste lecture text, upload `.txt` / `.pdf` files (client-side lazy-loaded `pdfjs-dist`, capped at `5 MB` and `25` pages), or drop `.txt` / `.pdf` files on desktop via HTML5 drag-and-drop. | Must Have | Enables a 5-second zero-login demo and fast desktop ingestion. |
| **FR-02** | The system shall process input via a single structured JSON Gemini API call (routed through `api/gemini.js` in production) to generate `title`, `category`, `summaryPoints`, `eli5Text`, `glossary`, `quiz`, and `flashcards` in English (default) or any of 7 opt-in languages (`en`, `id`, `fr`, `es`, `ar`, `ru`, `zh`), using zero-cost local language detection (`detectLanguageLocally`) with a confirmation strip when live AI is available, locking `Output Language` to `English` (`"English only in Demo Mode"`) when unconfigured, and labeling workspace output `Gemini` vs `Demo Pack`. | Must Have | Eliminates manual prompt engineering while safely supporting multilingual learners. |
| **FR-03** | The system shall provide an **Instant Accessibility Panel** featuring font switching (*Editorial Sans* / *OpenDyslexic*-style), font size (`14–24px`), `line-height` (`1.4–2.2`), `letter-spacing` (`0–0.12em`), 5 calm themes (*Studio White, Warm Cream, Soft Mint, Dark Slate, High Contrast*), and accessible pointer/disabled cursors. | Must Have | Directly resolves visual stress and dyslexia barriers. |
| **FR-04** | The system shall provide a **Reading Ruler / Spotlight Overlay** active on desktop and tablet viewports (`>= 768px` via `matchMedia`) that tracks cursor Y-coordinates or `ArrowUp`/`ArrowDown` keys and softly dims surrounding lines; both the `Ruler` toggle and overlay remain hidden on mobile viewports (`< 768px`) without mutating `klarread_prefs.readingRuler`. | Must Have | Signature focus aid for ADHD on wide screens without cluttering mobile viewports. |
| **FR-05** | The system should provide a **Script-Aware Bionic Reading Mode** (bolding the leading ~45% of each word client-side via React elements) toggleable with one click, gracefully skipping Arabic (`ar`) and Chinese (`zh`) scripts with an explanatory tooltip. | Should Have | Zero-API-cost typographic innovation respectful of non-Latin scripts. |
| **FR-06** | The system should provide an **Inline Smart Glossary**: clicking a Unicode word-boundary-matched underlined term opens an accessible `dir`-aware popover (`Escape` / outside-click dismissal) showing a concise definition and analogy without losing reading position. | Should Have | Prevents cognitive overload and context switching across LTR and RTL texts. |

### 3.2 Audio Companion & Active Evaluation Module (Dual-Pane)
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-07** | The system shall provide a **Synchronized Text-to-Speech (TTS)** player via `Web Speech API` (`lang` synced to `bcp47`) with `Listen/Pause/Resume/Stop` controls, variable speed (`0.75x`, `1.0x`, `1.25x`, `1.5x`), real-time sentence/word highlighting (*karaoke highlight*), and a gentle inline notice if no matching OS voice is installed. | Must Have | High-impact *karaoke highlight* visual demo across languages. |
| **FR-08** | The system shall render an **Interactive Auto-Quiz** (3–5 MCQs) in the right pane featuring instant grading, icon + text indicators, concise rationales, final Score Card, and `dir`-aware (`rtl` for Arabic) content rendering. | Must Have | Unified split-screen active study workspace. |
| **FR-09** | The system should provide **Interactive Flip Flashcards** with self-rating buttons (`Again / Hard / Easy`) that dynamically re-sort the deck via a spaced repetition priority algorithm (`0–100` mastery score) and respect `dir` on card text. | Should Have | Practical application of sorting algorithms. |
| **FR-10** | The system should provide a **Feynman Voice Check**: users explain key concepts via `SpeechRecognition` (synced to `bcp47`) or an editable `dir`-aware textarea, and the system grades recall via Gemini (`AI Evaluation`) or deterministic local heuristics (`Local Evaluation`), listing covered and missed concepts. | Could Have | Differentiated active-recall feature with offline reliability. |

### 3.3 Self-Measurement, Anti-Burnout & Reliability Module
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-11** | The system shall log **Self-Measurement** metrics to `localStorage` (`klarread_history`): total materials simplified, average quiz score, active focus minutes, flashcards reviewed, Feynman checks, and a **Weak-Topic Alert** highlighting the lowest-scoring topic. | Must Have | Directly satisfies self-measurement & waste-reduction goals. |
| **FR-12** | The system should provide an integrated **Focus Pomodoro Timer** (`25:00` focus / `05:00` break) inside the header featuring a workspace-scoped **Dim Study Panel** toggle (`"Dims quiz & recall panel while reading"`, shown only inside the Dual-Pane Workspace), a persistent **Hide Clock** toggle (`showTimerClock` in `klarread_prefs`) replacing ticking digits with a static `Focus` / `Break` label, and an optional sensory-friendly Web Audio completion chime (`timerSoundEnabled` persisted in `klarread_prefs` with mute toggle). | Should Have | Supports learner mental wellbeing without visual timer anxiety or external audio dependencies. |
| **FR-13** | The system shall include a **Graceful Fallback Mode**, a **Sample Materials Grid** (3 English academic samples: Computer Science, Biology, Law & Society), a calm header (hiding the `Live AI` badge when connected and surfacing `Demo Mode` only when unconfigured or on fallback), and Demo Mode `Output Language` locking to `English` so the app never crashes without an API key. | Must Have | Guarantees zero-crash evaluation for hackathon judges. |

---

## 4. Non-Functional Requirements (Quality Attributes)

| NFR ID | Quality Category | Requirement Specification | Quantitative Metric & Verification |
| :--- | :--- | :--- | :--- |
| **NFR-P-01** | Performance | Initial page load time shall not exceed 3.0 seconds on standard broadband connections; heavy PDF dependencies shall load on demand. | Lazy-loaded `pdfjs-dist` chunk; entry JS `< 370 kB` (`~110 kB` gzip). |
| **NFR-P-02** | Performance | UI accessibility toggles and Reading Ruler movement (`>= 768px`) shall feel instantaneous without jank. | Client-side UI response latency `< 100 ms` (`requestAnimationFrame`). |
| **NFR-A-01** | Accessibility | Text-to-background contrast ratios across all 5 reading themes shall meet web accessibility standards. | Minimum contrast **4.5:1 (WCAG 2.1 AA)**; full keyboard navigation (`Tab/Enter/Space/Escape/ArrowUp/ArrowDown`). |
| **NFR-U-01** | Usability | A first-time user shall be able to load material, enable dyslexia mode, and generate a quiz in under 30 seconds. | Zero-instruction first-attempt walkthrough test. |
| **NFR-R-01** | Reliability | The application shall never crash or render a blank screen if offline or if Gemini API quota is exceeded. | Automatic graceful fallback to local Demo Mode study packs and local Feynman heuristics. |
| **NFR-S-01** | Privacy & Security | User study materials shall remain client-side in `localStorage` and never be persisted on developer-owned servers; production API keys shall remain strictly server-side inside `api/gemini.js`. | Network Tab & `dist/` bundle audit; zero personal data collection and zero secret leakage in `dist/`. |
| **NFR-PT-01** | Portability | The interface shall adapt cleanly across desktop (`1280px+`), tablet (`768px`), and mobile viewports (`375px+`), including two-row mobile header wrapping and RTL study content rendering. | Verified across `375px`, `600px`, `768px`, and `1280px+`. |

---

## 5. UML Modeling: Use Case Diagram

### 5.1 Actor Identification
* **Primary Actor — Inclusive Learner / Student:** Inputs study materials, customizes reading accessibility, listens to synchronized audio, completes quizzes/flashcards/Feynman checks, and tracks progress.
* **Supporting Actor — Gemini AI API (via Vercel Proxy):** External service accessed server-side through `api/gemini.js` (or locally in dev) processing text into ELI5 summaries, glossaries, quizzes, flashcards, and Feynman evaluations.
* **Supporting Actor — Web Speech API:** Native browser engine powering *Text-to-Speech* and *Speech-to-Text*.

### 5.2 Use Case Diagram Blueprint (Mermaid / UML)
```mermaid
flowchart LR
    User([Inclusive Learner / Student])
    Gemini([<<Supporting Actor>>\nGemini AI Proxy])
    Speech([<<Supporting Actor>>\nWeb Speech API])

    subgraph KlarRead ["<<system>> KlarRead Web Workspace"]
        UC1((UC-01: Input Material\nText / PDF / Drop))
        UC2((UC-02: 1-Click ELI5\n& Quiz Generation))
        UC3((UC-03: Configure\nAccessibility Panel))
        UC4((UC-04: Toggle\nReading Ruler))
        UC5((UC-05: Toggle\nBionic Reading))
        UC6((UC-06: Play Synced\nTTS Audio))
        UC7((UC-07: Complete Quiz\n& Flashcards))
        UC8((UC-08: Feynman\nVoice Check))
        UC9((UC-09: View Progress\n& Weak-Topic Alert))
    end

    User --- UC1
    User --- UC3
    User --- UC6
    User --- UC7
    User --- UC8
    User --- UC9

    UC1 -. "<<include>>" .-> UC2
    UC3 -. "<<extend>>" .-> UC4
    UC3 -. "<<extend>>" .-> UC5
    UC7 -. "<<include>>" .-> UC9

    UC2 --- Gemini
    UC8 --- Gemini
    UC6 --- Speech
    UC8 --- Speech
```

### 5.3 Critical Use Case Narrative Specification
#### UC-02: 1-Click Material Transformation (ELI5, Glossary & Quiz)
* **Primary Actor:** Inclusive Learner / Student | **Supporting Actor:** Gemini AI API (via `api/gemini.js`)
* **Preconditions:** KlarRead is open; user has pasted text (≥ 20 words), dropped/uploaded `.txt`/`.pdf`, or selected a *Sample Material*. `Output Language` is selectable among 7 languages when live AI is configured, or locked to `English` in Demo Mode.
* **Basic Flow:**
  1. User optionally confirms a detected language prompt (when live AI is available) and clicks **"Simplify & Generate Study Pack"**.
  2. System validates input length and displays a calm loading state.
  3. System invokes `POST /api/gemini` (`action: 'studyPack'`, validated `language`) requesting structured JSON (`title`, `category`, `summaryPoints`, `eli5Text`, `glossary`, `quiz`, `flashcards`).
  4. System validates the JSON schema and transitions into the split-pane workspace: adaptive reader on the left (`dir` set per language), active quiz/flashcards/Feynman on the right.
  5. System logs the session metadata to `localStorage` (`klarread_history`).
* **Exception Flow:**
  * *Flow 3a (API Timeout / Missing Key / Rate Limit / Invalid Schema):* System surfaces a calm `Demo Mode` indicator and dismissible inline notice, serving a curated sample or `buildFallbackStudyPack()` in English without breaking the workflow.
* **Postconditions:** Split-pane workspace is ready for accessible reading, synchronized audio playback, and active evaluation.
* **Traceability:** `FR-01`, `FR-02`, `FR-06`, `FR-08`, `FR-13`, `NFR-P-02`, `NFR-R-01`, `NFR-S-01`.

---

## 6. UML Modeling: Activity Diagram & Algorithms

### 6.1 Business Process Transformation: *As-Is* vs. *To-Be*
| Dimension | *As-Is* Process (Standard PDF / Chat AI) | *To-Be* Process (**KlarRead**) |
| :--- | :--- | :--- |
| **Visual Comfort** | Dense walls of text causing rapid eye strain and lost focus. | Adaptive reading canvas (*OpenDyslexic*, desktop *Reading Ruler*, script-aware *Bionic Reading*, 5 WCAG AA themes, RTL study support). |
| **Workflow Efficiency** | Repetitive manual prompting to summarize and request quizzes. | **1-Click** instant generation of ELI5, glossary, quiz, and flashcards with drag-and-drop `.txt`/`.pdf` ingestion. |
| **Comprehension Check** | Passive rereading (*learning waste*). | Auto-graded MCQs, adaptive flashcards, and *Feynman Voice Check* with local fallback. |
| **Self-Measurement** | No visibility into weak topics or effective focus time. | Local analytics dashboard automatically surfacing *Weak-Topic Alerts*, `Hide Clock`, and `Dim Study Panel` focus controls. |

### 6.2 Activity Diagram (*Swimlane* — Unified Learning Flow)
```mermaid
flowchart TD
    subgraph Learner ["Inclusive Learner"]
        A([Start]) --> B[Paste / Drop PDF / Load Sample]
        B --> C[Select Language & Click Generate]
        G[Adjust Accessibility: Font / Ruler / Bionic / TTS] --> H[Read Text & Click Glossary]
        H --> I[Complete Quiz / Flashcards / Feynman]
    end

    subgraph System ["KlarRead Frontend & Proxy System"]
        C --> D{Valid Input?}
        D -- No --> E[Show Inline Validation]
        E --> B
        D -- Yes --> F[Call Gemini Proxy / Local Fallback]
        F --> F2[Render Split-Pane UI & Script-Aware Text]
        F2 --> G
        I --> J[Compute Score & Update SM-2 Priority Queue]
        J --> K[Save Metrics to localStorage & Update Weak-Topic Alert]
        K --> L([End])
    end
```

### 6.3 Core Client-Side Algorithms
1. **Script-Aware Bionic Text Transformation (`O(n)`):** Tokenizes Unicode word segments, whitespace, and punctuation in a single pass (`tokenizeBionicText`), computes prefix length `Math.ceil(word.length * 0.45)` per sub-segment (handling hyphenated words cleanly), tracks character offsets for TTS word highlights, and renders React elements (`React.createElement`) without `dangerouslySetInnerHTML`. Automatically bypassed when `!langConfig.supportsBionic` (`ar`, `zh`).
2. **Spaced Repetition / Weak-Topic Priority Sorting (`O(n log n)`):** Assigns each flashcard a `0–100` `difficultyScore` updated by `Again / Hard / Easy` feedback (`rateFlashcard`), sorting lower-mastery cards to the front of the review queue (`sortDeckByPriority`), while `rankWeakTopics` ranks completed quiz categories lowest-average-first.
3. **Reading Ruler Coordinate Tracking (`O(1)`):** Active only on viewports `>= 768px` (`window.matchMedia('(min-width: 768px)')`). Throttles `onMouseMove` events with `requestAnimationFrame`, clamping Y-coordinates within container bounds and translating the spotlight band via GPU-accelerated `transform: translate3d()`.
4. **Zero-Cost Local Language Detection (`O(n)`):** `detectLanguageLocally` inspects Unicode script ratios (CJK `\u4E00-\u9FFF`, Arabic `\u0600-\u06FF`, Cyrillic `\u0400-\u04FF`) and scores Latin stopwords/diacritics (`en`, `id`, `fr`, `es`), returning `null` for inputs under 10 words/CJK characters or ambiguous passages.

---

## 7. Requirements Traceability Matrix (RTM)

| Requirement ID | Feature Summary | UML Artifact | QA Test Case ID |
| :--- | :--- | :--- | :--- |
| **FR-01, FR-02** | Text/PDF/drag-drop input, 7-language opt-in, Demo Mode lock, & proxy JSON transformation | `UC-01`, `UC-02` | `TC-FR-01`: Verify split output (ELI5, glossary, quiz, flashcards), lazy PDF extraction, language detection strip, and Demo Mode English lock. |
| **FR-03, FR-04, FR-05** | Accessibility panel, desktop/tablet `>= 768px` *Reading Ruler*, & script-aware *Bionic Reading* | `UC-03`, `UC-04`, `UC-05` | `TC-FR-03`: Verify `< 100 ms` visual updates, mobile `< 768px` ruler hiding without mutating `klarread_prefs`, and `ar`/`zh` bionic skip. |
| **FR-06** | Inline Smart Glossary (`dir`-aware popover) | `UC-03` | `TC-FR-06`: Verify Unicode boundary highlighting, `Escape`/outside-click close, and RTL rendering in Arabic. |
| **FR-07** | Synchronized `bcp47` TTS + variable speed control | `UC-06` | `TC-FR-07`: Verify `bcp47` audio playback, `0.75x–1.5x` speed switching, and missing-voice inline notice. |
| **FR-08, FR-09, FR-10** | Auto-quiz, adaptive flashcards, & Feynman Voice Check | `UC-07`, `UC-08` | `TC-FR-08`: Verify accurate scoring, SM-2 queue re-sorting, and `SpeechRecognition` / `Local Evaluation` fallback. |
| **FR-11, FR-12** | Self-Measurement dashboard, *Weak-Topic Alert*, Pomodoro `Dim Study Panel`, `Hide Clock`, & Web Audio chime | `UC-09` | `TC-FR-11`: Verify `klarread_history`, `showTimerClock`, & `timerSoundEnabled` persistence across reloads and workspace-only `Dim Study Panel`. |
| **FR-13** | Graceful fallback, calm header, & sample materials | `UC-02` | `TC-FR-13`: Disconnect API key; verify `Demo Mode` pill, English language lock, and zero-crash fallback. |
| **NFR-A-01, NFR-S-01** | WCAG 2.1 AA contrast (`≥ 4.5:1`) & server-side proxy key safety | Global UI & Proxy | `TC-NFR-S1`: Audit `dist/` for zero leaked keys and verify `api/gemini.js` status/error handling. |

---

## 8. Formal Inspection Checklist (ISO/IEC/IEEE 29148:2011)

| No | IEEE 29148 Quality Criterion | Application in KlarRead SRS | Status |
| :--- | :--- | :--- | :--- |
| 1 | **Complete** | Covers primary, alternative, multilingual, and exception (*fallback*) flows plus constraints. | **PASS** |
| 2 | **Correct** | Directly addresses *underserved learners* and **Code for Humanity** criteria. | **PASS** |
| 3 | **Feasible** | Verified in production on Vercel (`https://klarread.me`) with React/Vite + serverless proxy. | **PASS** |
| 4 | **Necessary** | Every requirement supports accessibility, active recall, privacy, or self-measurement. | **PASS** |
| 5 | **Prioritized** | All requirements explicitly classified via **MoSCoW** (*Must / Should / Could*). | **PASS** |
| 6 | **Unambiguous** | Replaces vague terms with measurable metrics (`< 3.0 s`, `>= 768px`, `4.5:1`, `O(n)`). | **PASS** |
| 7 | **Verifiable** | Every item maps to a concrete `TC-FR-xx` / `TC-NFR-xx` test case. | **PASS** |
| 8 | **Traceable** | Unique IDs link requirements, UML artifacts, and QA tests in the RTM. | **PASS** |
