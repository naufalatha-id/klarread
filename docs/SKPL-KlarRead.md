# SOFTWARE REQUIREMENTS SPECIFICATION (SRS)
## WEB PLATFORM: KlarRead
*Inclusive AI Study Reader, Focus Companion & Learning Self-Measurement Hub*

| Document Attribute | Official Specification |
| :--- | :--- |
| **Document ID** | `SRS-KLR-2026-001` |
| **Document Version** | `2.0 (Expanded Innovation Baseline)` |
| **Reference Standards** | ISO/IEC/IEEE 29148:2011 & IEEE Std 830-1998 |
| **Target Competition** | Code for Humanity — Devpost (Global Online Hackathon) |
| **Hackathon Track** | Education + Web + Machine Learning/AI |
| **Academic Alignment** | Software Requirements Analysis & Design (AKPPL) & Algorithm Implementation |
| **Role & Deadline** | Solo Developer \| Submission Deadline: **January 15, 2027, 19:00 WIB** |
| **Included Models** | Formal Requirements (FR/NFR), Use Case Diagram, Activity Diagram, RTM, & IEEE Checklist |

---

## 1. Introduction

### 1.1 Document Purpose
This Software Requirements Specification (SRS) defines the functional requirements, non-functional quality attributes, UML interaction architecture, and innovative feature specifications for the **KlarRead** web platform. It serves as the single source of truth throughout development in **Antigravity IDE**, public GitHub repository documentation, and verifiable evidence of enterprise-grade software engineering planning.

### 1.2 Product Scope
**KlarRead** is an inclusive web application that transforms dense learning materials (PDFs, articles, or lecture notes) into a **Specialized Inclusive Learning Workspace**. It is tailored for learners facing reading or focus barriers (dyslexia, ADHD, low-vision, slow learners, and auditory learners) while directly addressing **self-measurement** and **reducing learning waste** (eliminating study hours lost to inaccessible, overly complex texts).

* **In-Scope (Release v1.0 — Expanded MVP):**
  * **Client-Side Web App (React + Vite + Tailwind CSS):** Runs entirely in the browser with zero installation or mandatory login.
  * **Dual-Pane Smart Workspace:** Left pane for adaptive reading (plain language, *Reading Ruler*, *Bionic Reading*, *Dyslexia Mode*) and right pane for active recall (*Flashcards*, *Auto-Quiz*, *Feynman Voice Check*).
  * **Audio & Speech Integration:** Synchronized *Text-to-Speech* powered by the native `Web Speech API` and oral comprehension verification (*Speech-to-Text*).
  * **Self-Measurement & Analytics Hub:** Tracks focus time, topic mastery, and weak-topic alerts stored locally in `localStorage`.
  * **External AI Integration:** Structured JSON calls to the **Gemini API** with a bulletproof local *fallback/demo mode* to ensure uninterrupted reliability.
* **Out-of-Scope (Deferred to v2.0):**
  * Centralized user authentication (cloud login/register) and external backend databases.
  * Real-time multi-user classroom collaboration.
  * Server-side OCR processing for complex handwritten documents.

### 1.3 User Classes and Characteristics
| User Class | Profile & Characteristics | Primary Needs in KlarRead |
| :--- | :--- | :--- |
| **Inclusive Learners** *(Dyslexia, ADHD, Low-Vision)* | Students aged 15–25 who experience visual fatigue from dense walls of text and require high visual/audio customization. | Dyslexia-friendly fonts, generous line spacing, *Reading Ruler*, *Bionic Reading*, soft pastel themes, and synchronized TTS. |
| **Independent / *Underserved Learners*** | Students with limited access to private tutors studying from dense academic PDFs and lecture slides. | Instant plain-language simplification (*ELI5*), click-to-define inline glossary, auto-graded quizzes, and *Feynman Mode*. |
| **Auditory Learners** | Learners who retain information far more effectively through listening rather than passive visual reading. | Variable-speed voice reader (`0.75x`–`1.5x`) with real-time sentence/word highlighting (*karaoke highlight*). |

### 1.4 Definitions, Acronyms, and Abbreviations
* **SRS / SKPL:** Software Requirements Specification.
* **Bionic Reading:** A typography technique that bolds the initial characters of each word to guide eye fixation and sustain reading momentum.
* **ELI5 (*Explain Like I'm 5*):** Simplifying complex academic concepts into everyday language with concrete analogies.
* **SM-2 (SuperMemo 2):** A lightweight spaced repetition algorithm that prioritizes flashcard reviews based on self-rated difficulty.
* **RTM:** Requirements Traceability Matrix linking requirements bidirectionally to UML artifacts and QA test cases.

---

## 2. Overall System Description and Constraints

### 2.1 System Boundary
All accessibility UI manipulations, reading ruler tracking, basic `.txt`/`.pdf` text extraction, learning progress persistence (`localStorage`), and *Text-to-Speech* execute entirely on the client side (*browser*). The sole external dependency is the **Gemini API** for content simplification, quiz/flashcard generation, and response evaluation.

### 2.2 Operational Assumptions and Technical Dependencies
* **A-01 (Device & Browser):** Users access KlarRead via modern browsers (Chrome, Edge, Safari, Firefox) on desktop, tablet, or mobile devices supporting the `Web Speech API`.
* **A-02 (Connectivity):** Standard internet connectivity is required for live AI transformation; all accessibility reading tools and local history remain functional *offline* once loaded.
* **D-01 (Gemini API Free Tier):** Content simplification and quiz generation depend on Gemini API endpoint availability and quota.
* **D-02 (Web Speech API):** Available TTS voices depend on the user's operating system voice packs.

---

## 3. Functional Requirements

### 3.1 Transformation & Inclusive Reading Workspace Module
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-01** | The system shall allow users to paste lecture text or upload document files (`.txt` / `.pdf` via client-side extraction) in one click. | Must Have | Enables a 5-second zero-login demo for judges. |
| **FR-02** | The system shall process input via a single structured JSON Gemini API call to generate three parallel outputs: **Key Point Summary**, **Plain-Language Version (ELI5)**, and a **Hard-Term Glossary**. | Must Have | Eliminates repetitive manual prompt engineering. |
| **FR-03** | The system shall provide an **Instant Accessibility Panel** featuring font switching (*Editorial Sans* / *OpenDyslexic*-style), font size, `line-height`, `letter-spacing`, and 5 calm themes (*Studio White, Warm Cream, Soft Mint, Dark Slate, High Contrast*). | Must Have | Directly resolves visual stress and dyslexia barriers. |
| **FR-04** | The system shall provide a **Reading Ruler / Spotlight Overlay** that tracks cursor Y-coordinates or arrow keys and softly dims text outside the active reading line. | Must Have | Signature focus aid for ADHD and attention barriers. |
| **FR-05** | The system should provide a **Bionic Reading Mode** (bolding the leading ~45% of each word client-side) toggleable with one click. | Should Have | Zero-API-cost typographic innovation. |
| **FR-06** | The system should provide an **Inline Smart Glossary**: clicking an underlined difficult term opens a crisp popover showing a concise definition and analogy without losing reading position. | Should Have | Prevents cognitive overload and context switching. |

### 3.2 Audio Companion & Active Evaluation Module (Dual-Pane)
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-07** | The system shall provide a **Synchronized Text-to-Speech (TTS)** player via `Web Speech API` with `Play/Pause/Stop` controls, variable speed (`0.75x`, `1.0x`, `1.25x`, `1.5x`), and real-time sentence/word highlighting. | Must Have | High-impact *karaoke highlight* visual demo. |
| **FR-08** | The system shall render an **Interactive Auto-Quiz** (3–5 MCQs) in the right pane featuring instant grading and concise rationale explanations. | Must Have | Unified split-screen active study workspace. |
| **FR-09** | The system should provide **Interactive Flip Flashcards** with self-rating buttons (`Again / Hard / Easy`) that dynamically re-sort the deck via a spaced repetition priority algorithm. | Should Have | Practical application of sorting algorithms. |
| **FR-10** | The system should provide a **Feynman Voice Check**: users verbally explain key concepts via `Speech-to-Text`, and the AI evaluates completeness and highlights missed ideas. | Could Have | Differentiated active-recall feature. |

### 3.3 Self-Measurement, Anti-Burnout & Reliability Module
| FR ID | Functional Requirement Statement | Priority (MoSCoW) | Innovation / Value Proposition |
| :--- | :--- | :--- | :--- |
| **FR-11** | The system shall log **Self-Measurement** metrics to `localStorage`: total materials simplified, average quiz score, focus minutes, and a **Weak-Topic Alert** highlighting the lowest-scoring topic. | Must Have | Directly satisfies self-measurement & waste-reduction goals. |
| **FR-12** | The system should provide an integrated **Focus Pomodoro Timer** (`25:00` focus / `05:00` break) inside the header to prevent study burnout. | Should Have | Supports learner mental wellbeing and pacing. |
| **FR-13** | The system shall include a **Graceful Fallback Mode** and a **Sample Materials Grid** (3 academic samples: Computer Science, Biology, Law & Society) so the entire app works seamlessly without an API key. | Must Have | Guarantees zero-crash evaluation for hackathon judges. |

---

## 4. Non-Functional Requirements (Quality Attributes)

| NFR ID | Quality Category | Requirement Specification | Quantitative Metric & Verification |
| :--- | :--- | :--- | :--- |
| **NFR-P-01** | Performance | Initial page load time shall not exceed 3.0 seconds on standard broadband connections. | *First Contentful Paint* / Lighthouse Performance ≥ 85. |
| **NFR-P-02** | Performance | UI accessibility toggles and Reading Ruler movement shall feel instantaneous without jank. | Client-side UI response latency `< 100 ms` (`requestAnimationFrame`). |
| **NFR-A-01** | Accessibility | Text-to-background contrast ratios across all themes shall meet web accessibility standards. | Minimum contrast **4.5:1 (WCAG 2.1 AA)**; full keyboard navigation (`Tab/Enter/Space/Escape`). |
| **NFR-U-01** | Usability | A first-time user shall be able to load material, enable dyslexia mode, and generate a quiz in under 30 seconds. | Zero-instruction first-attempt walkthrough test. |
| **NFR-R-01** | Reliability | The application shall never crash or render a blank screen if offline or if Gemini API quota is exceeded. | Automatic graceful fallback to local mock study packs. |
| **NFR-S-01** | Privacy & Security | User study materials shall remain client-side in `localStorage` and never be persisted on developer-owned servers. | Network Tab audit; zero personal data collection. |
| **NFR-PT-01** | Portability | The interface shall adapt cleanly across desktop (`1280px+`), tablet, and mobile viewports (`375px+`). | Verified via Browser DevTools Responsive Mode. |

---

## 5. UML Modeling: Use Case Diagram

### 5.1 Actor Identification
* **Primary Actor — Inclusive Learner / Student:** Inputs study materials, customizes reading accessibility, listens to synchronized audio, completes quizzes/flashcards, and tracks progress.
* **Supporting Actor — Gemini AI API:** External service processing text into ELI5 summaries, glossaries, quizzes, flashcards, and Feynman evaluations.
* **Supporting Actor — Web Speech API:** Native browser engine powering *Text-to-Speech* and *Speech-to-Text*.

### 5.2 Use Case Diagram Blueprint (Mermaid / UML)
```mermaid
flowchart LR
    User([Inclusive Learner / Student])
    Gemini([<<Supporting Actor>>\nGemini AI API])
    Speech([<<Supporting Actor>>\nWeb Speech API])

    subgraph KlarRead ["<<system>> KlarRead Web Workspace"]
        UC1((UC-01: Input Material\nText / PDF))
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
* **Primary Actor:** Inclusive Learner / Student | **Supporting Actor:** Gemini AI API
* **Preconditions:** KlarRead is open; user has pasted text (≥ 20 words) or selected a *Sample Material*.
* **Basic Flow:**
  1. User clicks **"Simplify & Generate Study Pack"**.
  2. System validates input length and displays a calm loading state.
  3. System invokes Gemini API requesting structured JSON (`summaryPoints`, `eli5Text`, `glossary`, `quiz`, `flashcards`).
  4. System parses the JSON and transitions into the split-pane workspace: adaptive reader on the left, active quiz/flashcards on the right.
  5. System logs the session metadata to `localStorage`.
* **Exception Flow:**
  * *Flow 3a (API Timeout / Missing Key / Rate Limit):* System displays a calm inline badge (`Demo Mode Active`) and seamlessly serves a local structured study pack without breaking the workflow.
* **Postconditions:** Split-pane workspace is ready for accessible reading, synchronized audio playback, and active evaluation.
* **Traceability:** `FR-01`, `FR-02`, `FR-06`, `FR-08`, `FR-13`, `NFR-P-02`, `NFR-R-01`.

---

## 6. UML Modeling: Activity Diagram & Algorithms

### 6.1 Business Process Transformation: *As-Is* vs. *To-Be*
| Dimension | *As-Is* Process (Standard PDF / Chat AI) | *To-Be* Process (**KlarRead**) |
| :--- | :--- | :--- |
| **Visual Comfort** | Dense walls of text causing rapid eye strain and lost focus. | Adaptive reading canvas (*OpenDyslexic*, *Reading Ruler*, *Bionic Reading*, pastel themes). |
| **Workflow Efficiency** | Repetitive manual prompting to summarize and request quizzes. | **1-Click** instant generation of ELI5, glossary, quiz, and flashcards. |
| **Comprehension Check** | Passive rereading (*learning waste*). | Auto-graded MCQs, adaptive flashcards, and *Feynman Voice Check*. |
| **Self-Measurement** | No visibility into weak topics or effective focus time. | Local analytics dashboard automatically surfacing *Weak-Topic Alerts*. |

### 6.2 Activity Diagram (*Swimlane* — Unified Learning Flow)
```mermaid
flowchart TD
    subgraph Learner ["Inclusive Learner"]
        A([Start]) --> B[Paste Text / Upload PDF / Load Sample]
        B --> C[Click 'Simplify & Generate Study Pack']
        G[Adjust Accessibility: Font / Ruler / Bionic / TTS] --> H[Read Text & Click Glossary]
        H --> I[Complete Quiz / Flashcards]
    end

    subgraph System ["KlarRead Frontend System"]
        C --> D{Valid Input?}
        D -- No --> E[Show Inline Validation]
        E --> B
        D -- Yes --> F[Call Gemini API / Local Fallback]
        F --> F2[Render Split-Pane UI & Bionic Text]
        F2 --> G
        I --> J[Compute Score & Update SM-2 Priority Queue]
        J --> K[Save Metrics to localStorage & Update Weak-Topic Alert]
        K --> L([End])
    end
```

### 6.3 Core Client-Side Algorithms
1. **Bionic Text Transformation (`O(n)`):** Tokenizes paragraphs by whitespace, computes prefix length `Math.ceil(word.length * 0.45)`, and wraps leading characters in `<strong>` tags without mutating raw source text.
2. **Spaced Repetition / Weak-Topic Priority Sorting (`O(n log n)`):** Assigns each flashcard a dynamic `difficultyScore` updated by `Again / Hard / Easy` feedback, sorting difficult cards to the front of the review queue.
3. **Reading Ruler Coordinate Tracking (`O(1)`):** Throttles `onMouseMove` events with `requestAnimationFrame`, clamping Y-coordinates within container bounds and translating the spotlight band via GPU-accelerated `transform: translateY()`.

---

## 7. Requirements Traceability Matrix (RTM)

| Requirement ID | Feature Summary | UML Artifact | QA Test Case ID |
| :--- | :--- | :--- | :--- |
| **FR-01, FR-02** | Text/PDF input & 1-click JSON transformation | `UC-01`, `UC-02` | `TC-FR-01`: Verify split output (ELI5, glossary, quiz, flashcards). |
| **FR-03, FR-04, FR-05** | Accessibility panel, *Reading Ruler*, & *Bionic Reading* | `UC-03`, `UC-04`, `UC-05` | `TC-FR-03`: Verify `< 100 ms` visual updates with zero layout lag. |
| **FR-07** | Synchronized TTS + variable speed control | `UC-06` | `TC-FR-07`: Verify audio playback & speed changes (`0.75x–1.5x`). |
| **FR-08, FR-09** | Auto-graded quiz & adaptive flashcards | `UC-07` | `TC-FR-08`: Verify accurate scoring & dynamic deck re-sorting. |
| **FR-11** | Self-Measurement dashboard & *Weak-Topic Alert* | `UC-09` | `TC-FR-11`: Verify persistence in `localStorage` after page reload. |
| **FR-13** | Graceful fallback & sample materials | `UC-02` | `TC-FR-13`: Disconnect API key; verify seamless demo mode. |
| **NFR-A-01** | WCAG 2.1 AA contrast (`≥ 4.5:1`) | Global UI | `TC-NFR-A1`: Audit via Lighthouse Accessibility Score ≥ 90. |

---

## 8. Formal Inspection Checklist (ISO/IEC/IEEE 29148:2011)

| No | IEEE 29148 Quality Criterion | Application in KlarRead SRS | Status |
| :--- | :--- | :--- | :--- |
| 1 | **Complete** | Covers primary, alternative, and exception (*fallback*) flows plus constraints. | **PASS** |
| 2 | **Correct** | Directly addresses *underserved learners* and **Code for Humanity** criteria. | **PASS** |
| 3 | **Feasible** | Achievable with client-side React/Vite + free-tier APIs within 29 days. | **PASS** |
| 4 | **Necessary** | Every requirement supports accessibility, innovation, or self-measurement. | **PASS** |
| 5 | **Prioritized** | All requirements explicitly classified via **MoSCoW** (*Must / Should / Could*). | **PASS** |
| 6 | **Unambiguous** | Replaces vague terms with measurable metrics (`< 3.0 s`, `4.5:1`, `O(n)`). | **PASS** |
| 7 | **Verifiable** | Every item maps to a concrete `TC-FR-xx` / `TC-NFR-xx` test case. | **PASS** |
| 8 | **Traceable** | Unique IDs link requirements, UML artifacts, and QA tests in the RTM. | **PASS** |