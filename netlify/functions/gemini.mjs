const DEFAULT_GEMINI_MODEL = 'gemini-3.5-flash-lite';
const UPSTREAM_TIMEOUT_MS = 9500;
const MAX_STUDY_INPUT_CHARS = 12000;
const MAX_FEYNMAN_INPUT_CHARS = 4000;

const TARGET_LANGUAGES = {
  en: 'US English (en-US)',
  id: 'Bahasa Indonesia',
  fr: 'French (Français)',
  es: 'Spanish (Español)',
  ar: 'Modern Standard Arabic (العربية)',
  ru: 'Russian (Русский)',
  zh: 'Simplified Chinese (中文)',
};

function normalizeLanguageCode(code) {
  if (typeof code === 'string') {
    const normalized = code.trim().toLowerCase();
    if (Object.prototype.hasOwnProperty.call(TARGET_LANGUAGES, normalized)) {
      return normalized;
    }
  }
  return 'en';
}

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
      description:
        'Short academic subject label in the target language.',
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

function jsonResponse(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateStudyPack(candidate) {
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

function buildStudyPackPrompt(rawText, languageCode) {
  const boundedText = rawText.trim().slice(0, MAX_STUDY_INPUT_CHARS);
  const targetLanguage = TARGET_LANGUAGES[languageCode] || TARGET_LANGUAGES.en;
  return [
    `You are an inclusive academic educator creating accessible study materials strictly in ${targetLanguage}.`,
    `Keep all JSON keys in English as defined by the schema, and write every value strictly in ${targetLanguage}:`,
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

function buildFeynmanPrompt(payload, languageCode) {
  const targetLanguage = TARGET_LANGUAGES[languageCode] || TARGET_LANGUAGES.en;
  const title = isNonEmptyString(payload.title) ? payload.title.trim() : 'Study Material';
  const summaryPoints = Array.isArray(payload.summaryPoints)
    ? payload.summaryPoints.filter(isNonEmptyString)
    : [];
  const glossary = Array.isArray(payload.glossary)
    ? payload.glossary.filter(
        (item) => item && typeof item === 'object' && isNonEmptyString(item.term)
      )
    : [];
  const boundedExplanation = payload.learnerExplanation
    .trim()
    .slice(0, MAX_FEYNMAN_INPUT_CHARS);

  const referenceSummary = summaryPoints
    .map((point, idx) => `${idx + 1}. ${point.trim()}`)
    .join('\n');
  const referenceGlossary = glossary
    .map(
      (item) =>
        `- ${item.term.trim()}: ${
          isNonEmptyString(item.definition) ? item.definition.trim() : ''
        }`
    )
    .join('\n');

  return [
    `You are an inclusive academic tutor evaluating a student using the Feynman Technique strictly in ${targetLanguage}.`,
    `Keep JSON keys in English and write coveredConcepts, missedConcepts, and feedback strictly in ${targetLanguage}.`,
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

export default async (req) => {
  const apiKey =
    typeof process.env.GEMINI_API_KEY === 'string'
      ? process.env.GEMINI_API_KEY.trim()
      : '';
  const model =
    typeof process.env.GEMINI_MODEL === 'string' && process.env.GEMINI_MODEL.trim()
      ? process.env.GEMINI_MODEL.trim()
      : DEFAULT_GEMINI_MODEL;

  if (req.method === 'GET') {
    return jsonResponse(
      {
        configured: Boolean(apiKey),
        model,
      },
      200
    );
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'method_not_allowed' }, 405);
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return jsonResponse({ error: 'invalid_json' }, 400);
  }

  const action = body?.action;
  const payload = body?.payload;

  if (action !== 'studyPack' && action !== 'feynman') {
    return jsonResponse({ error: 'invalid_action' }, 400);
  }

  if (!payload || typeof payload !== 'object') {
    return jsonResponse({ error: 'invalid_payload' }, 400);
  }

  if (action === 'studyPack' && !isNonEmptyString(payload.rawText)) {
    return jsonResponse({ error: 'invalid_payload' }, 400);
  }

  if (action === 'feynman' && !isNonEmptyString(payload.learnerExplanation)) {
    return jsonResponse({ error: 'invalid_payload' }, 400);
  }

  const languageCode = normalizeLanguageCode(payload.language);

  if (!apiKey) {
    return jsonResponse({ error: 'missing_api_key', language: languageCode }, 503);
  }

  const promptText =
    action === 'studyPack'
      ? buildStudyPackPrompt(payload.rawText, languageCode)
      : buildFeynmanPrompt(payload, languageCode);
  const responseSchema =
    action === 'studyPack' ? STUDY_PACK_SCHEMA : FEYNMAN_EVAL_SCHEMA;
  const temperature = action === 'studyPack' ? 0.3 : 0.2;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent`;

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), UPSTREAM_TIMEOUT_MS);

  try {
    const upstreamRes = await fetch(endpoint, {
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

    if (upstreamRes.status === 429) {
      return jsonResponse({ error: 'rate_limited' }, 429);
    }

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      return jsonResponse({ error: 'upstream_auth_error' }, 502);
    }

    if (!upstreamRes.ok) {
      return jsonResponse(
        { error: 'upstream_error', status: upstreamRes.status },
        502
      );
    }

    const upstreamPayload = await upstreamRes.json();
    const candidateText =
      upstreamPayload?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';

    const parsed = JSON.parse(candidateText);
    const isValid =
      action === 'studyPack'
        ? validateStudyPack(parsed)
        : validateFeynmanResult(parsed);

    if (!isValid) {
      return jsonResponse({ error: 'invalid_upstream_schema' }, 502);
    }

    return jsonResponse({ data: parsed, model, language: languageCode }, 200);
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return jsonResponse({ error: 'upstream_timeout' }, 502);
    }
    return jsonResponse({ error: 'upstream_network_error' }, 502);
  } finally {
    clearTimeout(timeoutId);
  }
};
