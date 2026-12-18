import { SAMPLE_MATERIALS, buildFallbackStudyPack } from '../data/sampleMaterials.js';
import { evaluateFeynmanLocally } from '../utils/feynmanEvaluator.js';
import { getLanguageConfig, normalizeLanguageCode } from '../utils/languageConfig.js';

const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const PROXY_ENDPOINT = '/.netlify/functions/gemini';
const PROBE_TIMEOUT_MS = 3000;
const REQUEST_TIMEOUT_MS = 20000;
export const MAX_INPUT_CHARS = 12000;
export const MAX_FEYNMAN_CHARS = 4000;

let cachedStatusPromise = null;

const STUDY_PACK_SCHEMA = {
  type: 'OBJECT',
  required: [
    'title',
    'category',
    'summaryPoints',
    'eli5Text',
    'glossary',
    'quiz',
    'flashcards',
  ],
  properties: {
    title: {
      type: 'STRING',
      description: 'Concise editorial title in the target language (maximum 8 words).',
    },
    category: {
      type: 'STRING',
      description: 'Short academic subject label in the target language.',
    },
    summaryPoints: {
      type: 'ARRAY',
      description: '4 to 6 concise key takeaways in the target language.',
      items: { type: 'STRING' },
    },
    eli5Text: {
      type: 'STRING',
      description:
        '3 to 4 short, readable plain-language paragraphs in the target language separated by blank lines (\\n\\n).',
    },
    glossary: {
      type: 'ARRAY',
      description: '4 to 6 difficult academic terms with plain definitions and analogies in the target language.',
      items: {
        type: 'OBJECT',
        required: ['term', 'definition', 'analogy'],
        properties: {
          term: { type: 'STRING' },
          definition: { type: 'STRING' },
          analogy: { type: 'STRING' },
        },
      },
    },
    quiz: {
      type: 'ARRAY',
      description: '5 multiple-choice comprehension questions in the target language.',
      items: {
        type: 'OBJECT',
        required: ['question', 'options', 'correctIndex', 'explanation'],
        properties: {
          question: { type: 'STRING' },
          options: {
            type: 'ARRAY',
            items: { type: 'STRING' },
          },
          correctIndex: { type: 'INTEGER' },
          explanation: { type: 'STRING' },
        },
      },
    },
    flashcards: {
      type: 'ARRAY',
      description: '5 active-recall flashcards in the target language.',
      items: {
        type: 'OBJECT',
        required: ['front', 'back'],
        properties: {
          front: { type: 'STRING' },
          back: { type: 'STRING' },
        },
      },
    },
  },
};

const FEYNMAN_EVAL_SCHEMA = {
  type: 'OBJECT',
  required: ['scorePct', 'coveredConcepts', 'missedConcepts', 'feedback'],
  properties: {
    scorePct: {
      type: 'INTEGER',
      description: 'Comprehension mastery score from 0 to 100.',
    },
    coveredConcepts: {
      type: 'ARRAY',
      description: 'Key takeaways or terms accurately explained by the learner.',
      items: { type: 'STRING' },
    },
    missedConcepts: {
      type: 'ARRAY',
      description: 'Important concepts or nuances omitted or needing clarification.',
      items: { type: 'STRING' },
    },
    feedback: {
      type: 'STRING',
      description:
        'Concise, encouraging editorial feedback paragraph in the target language highlighting strengths and next steps.',
    },
  },
};

function isDevRuntime() {
  return (
    typeof import.meta !== 'undefined' &&
    Boolean(import.meta.env && import.meta.env.DEV)
  );
}

function isProdRuntime() {
  return (
    typeof import.meta !== 'undefined' &&
    Boolean(import.meta.env && import.meta.env.PROD)
  );
}

// Guarded behind import.meta.env.DEV so Vite strips VITE_GEMINI_API_KEY from production dist/
function getDevApiKey() {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
    const key = import.meta.env.VITE_GEMINI_API_KEY;
    return typeof key === 'string' ? key.trim() : '';
  }
  return '';
}

function getDevModelId() {
  if (typeof import.meta !== 'undefined' && import.meta.env && import.meta.env.DEV) {
    const model = import.meta.env.VITE_GEMINI_MODEL;
    return typeof model === 'string' && model.trim()
      ? model.trim()
      : DEFAULT_GEMINI_MODEL;
  }
  return DEFAULT_GEMINI_MODEL;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Synchronous baseline check (only true in local dev when VITE_GEMINI_API_KEY is set).
 * Production builds rely on probeLiveAIStatus() against /.netlify/functions/gemini.
 */
export function isLiveAIConfigured() {
  return getDevApiKey().length > 0;
}

/**
 * Probes /.netlify/functions/gemini once per session to check server-side proxy status,
 * falling back to VITE_GEMINI_API_KEY only in local dev when no proxy server is running.
 *
 * @returns {Promise<{ configured: boolean, source: 'proxy' | 'direct_dev', model: string }>}
 */
export function probeLiveAIStatus() {
  if (cachedStatusPromise) return cachedStatusPromise;

  cachedStatusPromise = (async () => {
    if (typeof fetch === 'function') {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

      try {
        const res = await fetch(PROXY_ENDPOINT, {
          method: 'GET',
          headers: { Accept: 'application/json' },
          signal: controller.signal,
        });

        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          const data = await res.json();
          if (typeof data?.configured === 'boolean') {
            return {
              configured: data.configured,
              source: 'proxy',
              model:
                typeof data.model === 'string' && data.model.trim()
                  ? data.model.trim()
                  : DEFAULT_GEMINI_MODEL,
            };
          }
        }
      } catch {
        // Proxy unreachable or timed out; fall through safely
      } finally {
        clearTimeout(timeoutId);
      }
    }

    if (isDevRuntime()) {
      return {
        configured: getDevApiKey().length > 0,
        source: 'direct_dev',
        model: getDevModelId(),
      };
    }

    return {
      configured: false,
      source: 'proxy',
      model: DEFAULT_GEMINI_MODEL,
    };
  })();

  return cachedStatusPromise;
}

/**
 * Rigorously validates a parsed JSON study pack candidate before admitting it to the UI.
 *
 * @param {unknown} candidate
 * @returns {boolean}
 */
export function validateStudyPack(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;

  if (!isNonEmptyString(candidate.title)) return false;
  if (!isNonEmptyString(candidate.category)) return false;
  if (!isNonEmptyString(candidate.eli5Text)) return false;

  if (
    !Array.isArray(candidate.summaryPoints) ||
    candidate.summaryPoints.length === 0 ||
    !candidate.summaryPoints.every(isNonEmptyString)
  ) {
    return false;
  }

  if (
    !Array.isArray(candidate.glossary) ||
    candidate.glossary.length === 0 ||
    !candidate.glossary.every(
      (item) =>
        item &&
        typeof item === 'object' &&
        isNonEmptyString(item.term) &&
        isNonEmptyString(item.definition) &&
        isNonEmptyString(item.analogy)
    )
  ) {
    return false;
  }

  if (
    !Array.isArray(candidate.quiz) ||
    candidate.quiz.length === 0 ||
    !candidate.quiz.every(
      (q) =>
        q &&
        typeof q === 'object' &&
        isNonEmptyString(q.question) &&
        Array.isArray(q.options) &&
        q.options.length === 4 &&
        q.options.every(isNonEmptyString) &&
        Number.isInteger(q.correctIndex) &&
        q.correctIndex >= 0 &&
        q.correctIndex <= 3 &&
        (isNonEmptyString(q.explanation) || isNonEmptyString(q.rationale))
    )
  ) {
    return false;
  }

  if (
    !Array.isArray(candidate.flashcards) ||
    candidate.flashcards.length === 0 ||
    !candidate.flashcards.every(
      (card) =>
        card &&
        typeof card === 'object' &&
        isNonEmptyString(card.front) &&
        isNonEmptyString(card.back)
    )
  ) {
    return false;
  }

  return true;
}

function validateFeynmanResult(candidate) {
  if (!candidate || typeof candidate !== 'object') return false;
  if (typeof candidate.scorePct !== 'number' || !Number.isFinite(candidate.scorePct)) {
    return false;
  }
  if (
    !Array.isArray(candidate.coveredConcepts) ||
    !candidate.coveredConcepts.every((item) => typeof item === 'string')
  ) {
    return false;
  }
  if (
    !Array.isArray(candidate.missedConcepts) ||
    !candidate.missedConcepts.every((item) => typeof item === 'string')
  ) {
    return false;
  }
  if (!isNonEmptyString(candidate.feedback)) return false;
  return true;
}

function normalizeLiveStudyPack(validated, wordCount, languageCode = 'en') {
  const category = validated.category.trim();
  const timestamp = Date.now();
  const language = normalizeLanguageCode(languageCode);

  return {
    title: validated.title.trim(),
    category,
    discipline: category,
    language,
    wordCount,
    readingTime: `${Math.max(1, Math.ceil(wordCount / 180))} min`,
    summaryPoints: validated.summaryPoints.map((s) => s.trim()),
    eli5Text: validated.eli5Text.trim(),
    glossary: validated.glossary.map((item) => ({
      term: item.term.trim(),
      definition: item.definition.trim(),
      analogy: item.analogy.trim(),
    })),
    quiz: validated.quiz.map((q, index) => ({
      id: `live-q-${timestamp}-${index}`,
      question: q.question.trim(),
      options: q.options.map((opt) => opt.trim()),
      correctIndex: q.correctIndex,
      rationale: (q.explanation || q.rationale).trim(),
    })),
    flashcards: validated.flashcards.map((card, index) => ({
      id: `live-f-${timestamp}-${index}`,
      front: card.front.trim(),
      back: card.back.trim(),
    })),
  };
}

function resolveDemoFallbackPack({ rawText, sampleId, title, category }) {
  const trimmedRaw = String(rawText || '').trim();
  const matchedSample = SAMPLE_MATERIALS.find(
    (sample) =>
      (sampleId && sample.id === sampleId) ||
      sample.rawText.trim() === trimmedRaw
  );

  if (matchedSample) {
    const pack = matchedSample.studyPack;
    return {
      ...pack,
      category: pack.category || pack.discipline,
      language: 'en',
      wordCount: countWords(trimmedRaw || matchedSample.rawText),
    };
  }

  const fallback = buildFallbackStudyPack(trimmedRaw);
  return {
    ...fallback,
    title: title ? title.trim() : fallback.title,
    category: category ? category.trim() : fallback.discipline,
    discipline: category ? category.trim() : fallback.discipline,
    language: 'en',
    wordCount: countWords(trimmedRaw),
  };
}

async function callGeminiProxy(action, payload) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(PROXY_ENDPOINT, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
      },
      signal: controller.signal,
      body: JSON.stringify({ action, payload }),
    });

    const contentType = response.headers.get('content-type') || '';
    if (response.status === 404 || !contentType.includes('application/json')) {
      return { unavailable: true };
    }

    const body = await response.json();

    if (response.status === 503 || body?.error === 'missing_api_key') {
      return { ok: false, reason: 'missing_api_key', status: 503 };
    }

    if (response.status === 429 || body?.error === 'rate_limited') {
      return { ok: false, reason: 'rate_limit', status: 429 };
    }

    if (!response.ok || !body?.data) {
      return {
        ok: false,
        reason: body?.error || `http_${response.status}`,
        status: response.status,
      };
    }

    return { ok: true, data: body.data };
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    return {
      unavailable: !isTimeout,
      ok: false,
      reason: isTimeout ? 'timeout' : 'network_error',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

async function callDirectDevGemini(promptText, responseSchema, temperature) {
  const apiKey = getDevApiKey();
  if (!apiKey) {
    return { ok: false, reason: 'missing_api_key' };
  }

  const model = getDevModelId();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      signal: controller.signal,
      body: JSON.stringify({
        contents: [
          {
            role: 'user',
            parts: [{ text: promptText }],
          },
        ],
        generationConfig: {
          temperature,
          responseMimeType: 'application/json',
          responseSchema,
        },
      }),
    });

    if (!response.ok) {
      const reason =
        response.status === 429
          ? 'rate_limit'
          : response.status === 401 || response.status === 403
          ? 'auth_error'
          : `http_${response.status}`;
      return { ok: false, reason, status: response.status };
    }

    const payload = await response.json();
    const candidateText =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(candidateText);
    return { ok: true, data: parsed };
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    return { ok: false, reason: isTimeout ? 'timeout' : 'network_error' };
  } finally {
    clearTimeout(timeoutId);
  }
}

function buildStudyPackPrompt(boundedText, languageCode = 'en') {
  const langLabel = getLanguageConfig(languageCode).label;
  return [
    `You are an inclusive academic educator creating accessible study materials strictly in ${langLabel}.`,
    `Keep all JSON keys in English as defined by the schema, and write every value strictly in ${langLabel}:`,
    '1. title: concise editorial title (max 8 words).',
    '2. category: short academic subject label.',
    '3. summaryPoints: 4 to 6 concise key takeaways.',
    '4. eli5Text: 3 to 4 clear, plain-language paragraphs separated by blank lines (\\n\\n).',
    '5. glossary: 4 to 6 challenging terms appearing in the passage or topic, each with a concise definition and analogy.',
    '6. quiz: 5 multiple-choice questions, each with 4 options, valid 0-3 correctIndex, and concise explanation.',
    '7. flashcards: 5 active-recall flashcards (front prompt and back answer).',
    '',
    'SOURCE PASSAGE:',
    boundedText,
  ].join('\n');
}

function buildFeynmanPrompt(title, summaryPoints, glossary, boundedExplanation, languageCode = 'en') {
  const langLabel = getLanguageConfig(languageCode).label;
  const referenceSummary = summaryPoints
    .map((point, idx) => `${idx + 1}. ${point}`)
    .join('\n');
  const referenceGlossary = glossary
    .map((item) => `- ${item.term}: ${item.definition}`)
    .join('\n');

  return [
    `You are an inclusive academic tutor evaluating a student using the Feynman Technique strictly in ${langLabel}.`,
    `Keep JSON keys in English and write coveredConcepts, missedConcepts, and feedback strictly in ${langLabel}.`,
    'Grade generously for plain-language accuracy (do not penalize avoiding jargon if the concept is right), and clearly identify omitted ideas.',
    '',
    `TOPIC: ${title}`,
    'KEY TAKEAWAYS:',
    referenceSummary || 'None provided',
    '',
    'KEY TERMS:',
    referenceGlossary || 'None provided',
    '',
    'LEARNER EXPLANATION:',
    boundedExplanation,
  ].join('\n');
}

function formatFallbackNotice(reason, isFeynman = false) {
  if (reason === 'missing_api_key') {
    return isFeynman
      ? 'Local Evaluation active — graded deterministically in your browser.'
      : 'Demo Mode active — using local structured study packs.';
  }
  if (reason === 'rate_limit') {
    return isFeynman
      ? 'AI evaluation temporarily unavailable (rate limit) — graded locally.'
      : 'AI service temporarily unavailable (rate limit) — switched to local demo mode.';
  }
  if (reason === 'timeout') {
    return isFeynman
      ? 'AI evaluation timed out — graded locally.'
      : 'AI service timed out — switched to local demo mode.';
  }
  if (reason === 'invalid_schema' || reason === 'invalid_upstream_schema') {
    return isFeynman
      ? 'AI evaluation returned an unexpected format — graded locally.'
      : 'AI service returned an unexpected format — switched to local demo mode.';
  }
  return isFeynman
    ? 'AI evaluation temporarily unavailable — graded locally.'
    : 'AI service temporarily unavailable — switched to local demo mode.';
}

/**
 * Generates an English study pack via the Netlify Function proxy (production) or
 * local dev Gemini endpoint, seamlessly falling back to Demo Mode without throwing.
 *
 * @param {{ rawText: string, sampleId?: string | null, title?: string, category?: string }} params
 * @returns {Promise<{ pack: object, mode: 'live' | 'demo', fallbackReason: string | null, notice: string | null }>}
 */
export async function generateStudyPack({
  rawText,
  sampleId = null,
  title,
  category,
  language = 'en',
}) {
  const targetLang = normalizeLanguageCode(language);
  const raw = String(rawText || '').trim();
  const wasTruncated = raw.length > MAX_INPUT_CHARS;
  const boundedText = wasTruncated ? raw.slice(0, MAX_INPUT_CHARS) : raw;
  const wordCount = countWords(boundedText);

  const truncationSuffix = wasTruncated
    ? ' Input exceeded 12,000 characters and was trimmed for fast processing.'
    : '';
  const fallbackLangNote =
    targetLang !== 'en'
      ? ` Local offline fallback uses English templates (${getLanguageConfig(targetLang).label} generation requires Gemini).`
      : '';

  const buildFallbackEnvelope = (reason) => ({
    pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
    mode: 'demo',
    fallbackReason: reason,
    notice: `${formatFallbackNotice(reason, false)}${fallbackLangNote}${truncationSuffix}`,
  });

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
      mode: 'demo',
      fallbackReason: 'offline',
      notice: `Browser is offline — switched seamlessly to Demo Mode.${fallbackLangNote}${truncationSuffix}`,
    };
  }

  let outcome = { ok: false, reason: 'missing_api_key' };

  if (isProdRuntime()) {
    outcome = await callGeminiProxy('studyPack', {
      rawText: boundedText,
      language: targetLang,
    });
  } else if (isDevRuntime()) {
    const proxyAttempt = await callGeminiProxy('studyPack', {
      rawText: boundedText,
      language: targetLang,
    });
    if (!proxyAttempt.unavailable) {
      outcome = proxyAttempt;
    } else {
      outcome = await callDirectDevGemini(
        buildStudyPackPrompt(boundedText, targetLang),
        STUDY_PACK_SCHEMA,
        0.3
      );
    }
  }

  if (!outcome.ok) {
    return buildFallbackEnvelope(outcome.reason || 'network_error');
  }

  if (!validateStudyPack(outcome.data)) {
    return buildFallbackEnvelope('invalid_schema');
  }

  return {
    pack: normalizeLiveStudyPack(outcome.data, wordCount, targetLang),
    mode: 'live',
    fallbackReason: null,
    notice: wasTruncated
      ? 'Input exceeded 12,000 characters and was trimmed for fast processing.'
      : null,
  };
}

/**
 * Evaluates a learner's Feynman explanation via the Netlify Function proxy (production)
 * or local dev endpoint, with deterministic local fallback.
 *
 * @param {{ title?: string, summaryPoints?: string[], glossary?: Array<object>, learnerExplanation: string, language?: string }} params
 * @returns {Promise<{ result: object, mode: 'live' | 'demo', fallbackReason: string | null, notice: string | null }>}
 */
export async function evaluateFeynmanExplanation({
  title = 'Study Material',
  summaryPoints = [],
  glossary = [],
  learnerExplanation = '',
  language = 'en',
}) {
  const targetLang = normalizeLanguageCode(language);
  const trimmedExplanation = String(learnerExplanation || '').trim();
  const boundedExplanation =
    trimmedExplanation.length > MAX_FEYNMAN_CHARS
      ? trimmedExplanation.slice(0, MAX_FEYNMAN_CHARS)
      : trimmedExplanation;

  const localFallback = () =>
    evaluateFeynmanLocally({
      summaryPoints,
      glossary,
      learnerExplanation: boundedExplanation,
    });

  const fallbackLangNote =
    targetLang !== 'en'
      ? ` Local offline evaluation uses English keyword matching (${getLanguageConfig(targetLang).label} grading requires Gemini).`
      : '';

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: 'offline',
      notice: `Browser is offline — evaluated locally without network access.${fallbackLangNote}`,
    };
  }

  const proxyPayload = {
    title,
    summaryPoints,
    glossary,
    learnerExplanation: boundedExplanation,
    language: targetLang,
  };

  let outcome = { ok: false, reason: 'missing_api_key' };

  if (isProdRuntime()) {
    outcome = await callGeminiProxy('feynman', proxyPayload);
  } else if (isDevRuntime()) {
    const proxyAttempt = await callGeminiProxy('feynman', proxyPayload);
    if (!proxyAttempt.unavailable) {
      outcome = proxyAttempt;
    } else {
      outcome = await callDirectDevGemini(
        buildFeynmanPrompt(
          title,
          summaryPoints,
          glossary,
          boundedExplanation,
          targetLang
        ),
        FEYNMAN_EVAL_SCHEMA,
        0.2
      );
    }
  }

  if (!outcome.ok) {
    const reason = outcome.reason || 'network_error';
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: reason,
      notice: `${formatFallbackNotice(reason, true)}${fallbackLangNote}`,
    };
  }

  if (!validateFeynmanResult(outcome.data)) {
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: 'invalid_schema',
      notice: formatFallbackNotice('invalid_schema', true),
    };
  }

  return {
    result: {
      scorePct: Math.min(100, Math.max(0, Math.round(outcome.data.scorePct))),
      coveredConcepts: outcome.data.coveredConcepts
        .map((s) => s.trim())
        .filter(Boolean),
      missedConcepts: outcome.data.missedConcepts
        .map((s) => s.trim())
        .filter(Boolean),
      feedback: outcome.data.feedback.trim(),
      mode: 'live',
    },
    mode: 'live',
    fallbackReason: null,
    notice: null,
  };
}
