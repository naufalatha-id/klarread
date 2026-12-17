import { SAMPLE_MATERIALS, buildFallbackStudyPack } from '../data/sampleMaterials.js';
import { evaluateFeynmanLocally } from '../utils/feynmanEvaluator.js';

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const REQUEST_TIMEOUT_MS = 20000;
export const MAX_INPUT_CHARS = 12000;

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
      description: 'Concise editorial title in English (maximum 8 words).',
    },
    category: {
      type: 'STRING',
      description:
        'Short academic subject label in English (e.g., Computer Science, Biology, Law & Society, Economics).',
    },
    summaryPoints: {
      type: 'ARRAY',
      description: '4 to 6 concise key takeaways in English.',
      items: { type: 'STRING' },
    },
    eli5Text: {
      type: 'STRING',
      description:
        '3 to 4 short, readable plain-language paragraphs in English separated by blank lines (\\n\\n).',
    },
    glossary: {
      type: 'ARRAY',
      description: '4 to 6 difficult academic terms with plain definitions and analogies.',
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
      description: '5 multiple-choice comprehension questions in English.',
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
      description: '5 active-recall flashcards in English.',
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

function getEnv() {
  try {
    return typeof import.meta !== 'undefined' && import.meta.env
      ? import.meta.env
      : {};
  } catch {
    return {};
  }
}

function getApiKey() {
  const key = getEnv().VITE_GEMINI_API_KEY;
  return typeof key === 'string' ? key.trim() : '';
}

function getModelId() {
  const model = getEnv().VITE_GEMINI_MODEL;
  return typeof model === 'string' && model.trim()
    ? model.trim()
    : DEFAULT_GEMINI_MODEL;
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

/**
 * Reports whether a Gemini API key is configured in the Vite environment.
 * Never exposes the key itself.
 */
export function isLiveAIConfigured() {
  return getApiKey().length > 0;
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

function normalizeLiveStudyPack(validated, wordCount) {
  const category = validated.category.trim();
  const timestamp = Date.now();

  return {
    title: validated.title.trim(),
    category,
    discipline: category,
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
      wordCount: countWords(trimmedRaw || matchedSample.rawText),
    };
  }

  const fallback = buildFallbackStudyPack(trimmedRaw);
  return {
    ...fallback,
    title: title ? title.trim() : fallback.title,
    category: category ? category.trim() : fallback.discipline,
    discipline: category ? category.trim() : fallback.discipline,
    wordCount: countWords(trimmedRaw),
  };
}

/**
 * Generates an English study pack via the Gemini REST API or seamlessly falls back
 * to Demo Mode without throwing unhandled errors.
 *
 * @param {{ rawText: string, sampleId?: string | null, title?: string, category?: string }} params
 * @returns {Promise<{ pack: object, mode: 'live' | 'demo', fallbackReason: string | null, notice: string | null }>}
 */
export async function generateStudyPack({
  rawText,
  sampleId = null,
  title,
  category,
}) {
  const raw = String(rawText || '').trim();
  const wasTruncated = raw.length > MAX_INPUT_CHARS;
  const boundedText = wasTruncated ? raw.slice(0, MAX_INPUT_CHARS) : raw;
  const wordCount = countWords(boundedText);

  const truncationSuffix = wasTruncated
    ? ' Input exceeded 12,000 characters and was trimmed for fast processing.'
    : '';

  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
      mode: 'demo',
      fallbackReason: 'missing_api_key',
      notice: `Demo Mode active — add VITE_GEMINI_API_KEY for live AI generation.${truncationSuffix}`,
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
      mode: 'demo',
      fallbackReason: 'offline',
      notice: `Browser is offline — switched seamlessly to Demo Mode.${truncationSuffix}`,
    };
  }

  const model = getModelId();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const promptText = [
    'You are an inclusive academic educator creating accessible study materials strictly in US English (en-US).',
    'Analyze the provided study passage and generate:',
    '1. title: concise editorial title (max 8 words).',
    '2. category: short academic subject label (e.g., Computer Science, Biology, Law & Society, Economics).',
    '3. summaryPoints: 4 to 6 concise key takeaways.',
    '4. eli5Text: 3 to 4 clear, plain-language paragraphs separated by blank lines (\\n\\n).',
    '5. glossary: 4 to 6 challenging terms appearing in the text or topic, each with a concise definition and concrete analogy.',
    '6. quiz: 5 multiple-choice questions, each with 4 options, valid 0-3 correctIndex, and concise explanation.',
    '7. flashcards: 5 active-recall flashcards (front prompt and back answer).',
    '',
    'SOURCE PASSAGE:',
    boundedText,
  ].join('\n');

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
          temperature: 0.3,
          responseMimeType: 'application/json',
          responseSchema: STUDY_PACK_SCHEMA,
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

      return {
        pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
        mode: 'demo',
        fallbackReason: reason,
        notice: `Live AI unavailable (HTTP ${response.status}) — switched seamlessly to Demo Mode.${truncationSuffix}`,
      };
    }

    const payload = await response.json();
    const candidateText =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    const parsed = JSON.parse(candidateText);
    if (!validateStudyPack(parsed)) {
      return {
        pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
        mode: 'demo',
        fallbackReason: 'invalid_schema',
        notice: `Live AI returned an unexpected format — switched seamlessly to Demo Mode.${truncationSuffix}`,
      };
    }

    return {
      pack: normalizeLiveStudyPack(parsed, wordCount),
      mode: 'live',
      fallbackReason: null,
      notice: wasTruncated
        ? 'Input exceeded 12,000 characters and was trimmed for fast processing.'
        : null,
    };
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    return {
      pack: resolveDemoFallbackPack({ rawText: boundedText, sampleId, title, category }),
      mode: 'demo',
      fallbackReason: isTimeout ? 'timeout' : 'network_error',
      notice: isTimeout
        ? `Live AI request timed out — switched seamlessly to Demo Mode.${truncationSuffix}`
        : `Live AI unavailable (rate limit or network error) — switched seamlessly to Demo Mode.${truncationSuffix}`,
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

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
        'Concise, encouraging editorial feedback paragraph in US English highlighting strengths and next steps.',
    },
  },
};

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

/**
 * Evaluates a learner's Feynman explanation using Gemini AI with automatic fallback
 * to the deterministic local evaluator.
 *
 * @param {{ title?: string, summaryPoints?: string[], glossary?: Array<object>, learnerExplanation: string }} params
 * @returns {Promise<{ result: object, mode: 'live' | 'demo', fallbackReason: string | null, notice: string | null }>}
 */
export async function evaluateFeynmanExplanation({
  title = 'Study Material',
  summaryPoints = [],
  glossary = [],
  learnerExplanation = '',
}) {
  const trimmedExplanation = String(learnerExplanation || '').trim();
  const boundedExplanation =
    trimmedExplanation.length > 4000
      ? trimmedExplanation.slice(0, 4000)
      : trimmedExplanation;

  const localFallback = () =>
    evaluateFeynmanLocally({
      summaryPoints,
      glossary,
      learnerExplanation: boundedExplanation,
    });

  const apiKey = getApiKey();
  if (!apiKey) {
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: 'missing_api_key',
      notice: 'Local Evaluation active — add VITE_GEMINI_API_KEY for live AI Feynman grading.',
    };
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: 'offline',
      notice: 'Browser is offline — evaluated locally without network access.',
    };
  }

  const model = getModelId();
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const referenceSummary = summaryPoints
    .map((point, idx) => `${idx + 1}. ${point}`)
    .join('\n');
  const referenceGlossary = glossary
    .map((item) => `- ${item.term}: ${item.definition}`)
    .join('\n');

  const promptText = [
    'You are an inclusive academic tutor evaluating a student using the Feynman Technique strictly in US English (en-US).',
    'Compare the learner explanation against the reference takeaways and glossary.',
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
          temperature: 0.2,
          responseMimeType: 'application/json',
          responseSchema: FEYNMAN_EVAL_SCHEMA,
        },
      }),
    });

    if (!response.ok) {
      return {
        result: localFallback(),
        mode: 'demo',
        fallbackReason: `http_${response.status}`,
        notice: `Live AI unavailable (HTTP ${response.status}) — evaluated locally.`,
      };
    }

    const payload = await response.json();
    const candidateText =
      payload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    const parsed = JSON.parse(candidateText);

    if (!validateFeynmanResult(parsed)) {
      return {
        result: localFallback(),
        mode: 'demo',
        fallbackReason: 'invalid_schema',
        notice: 'Live AI returned an unexpected evaluation format — evaluated locally.',
      };
    }

    return {
      result: {
        scorePct: Math.min(100, Math.max(0, Math.round(parsed.scorePct))),
        coveredConcepts: parsed.coveredConcepts
          .map((s) => s.trim())
          .filter(Boolean),
        missedConcepts: parsed.missedConcepts
          .map((s) => s.trim())
          .filter(Boolean),
        feedback: parsed.feedback.trim(),
        mode: 'live',
      },
      mode: 'live',
      fallbackReason: null,
      notice: null,
    };
  } catch (error) {
    const isTimeout = error && error.name === 'AbortError';
    return {
      result: localFallback(),
      mode: 'demo',
      fallbackReason: isTimeout ? 'timeout' : 'network_error',
      notice: isTimeout
        ? 'Live AI evaluation timed out — evaluated locally.'
        : 'Live AI unavailable — evaluated locally.',
    };
  } finally {
    clearTimeout(timeoutId);
  }
}
