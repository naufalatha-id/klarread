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

export function normalizeLanguageCode(code) {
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
      description:
        '4 to 6 difficult academic terms with plain definitions and analogies in the target language.',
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

function sendJson(res, status, body) {
  res.setHeader('Cache-Control', 'no-store');
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  return res.status(status).json(body);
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

async function parseRequestBody(req) {
  const rawBody = req?.body;

  if (rawBody !== undefined && rawBody !== null) {
    if (typeof rawBody === 'string') {
      return JSON.parse(rawBody);
    }
    if (Buffer.isBuffer(rawBody)) {
      return JSON.parse(rawBody.toString('utf8'));
    }
    if (typeof rawBody === 'object') {
      return rawBody;
    }
    throw new Error('Unsupported body type');
  }

  if (req && typeof req[Symbol.asyncIterator] === 'function') {
    const chunks = [];
    for await (const chunk of req) {
      chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
    }
    const text = Buffer.concat(chunks).toString('utf8').trim();
    if (!text) {
      throw new Error('Empty request body');
    }
    return JSON.parse(text);
  }

  throw new Error('Missing request body');
}

export default async function handler(req, res) {
  const apiKey =
    typeof process.env.GEMINI_API_KEY === 'string'
      ? process.env.GEMINI_API_KEY.trim()
      : '';
  const model =
    typeof process.env.GEMINI_MODEL === 'string' && process.env.GEMINI_MODEL.trim()
      ? process.env.GEMINI_MODEL.trim()
      : DEFAULT_GEMINI_MODEL;

  if (req.method === 'GET') {
    return sendJson(res, 200, {
      configured: Boolean(apiKey),
      model,
    });
  }

  if (req.method !== 'POST') {
    return sendJson(res, 405, { error: 'method_not_allowed' });
  }

  let body;
  try {
    body = await parseRequestBody(req);
  } catch {
    return sendJson(res, 400, { error: 'invalid_json' });
  }

  const action = body?.action;
  const payload = body?.payload;

  if (action !== 'studyPack' && action !== 'feynman') {
    return sendJson(res, 400, { error: 'invalid_action' });
  }

  if (!payload || typeof payload !== 'object') {
    return sendJson(res, 400, { error: 'invalid_payload' });
  }

  if (action === 'studyPack' && !isNonEmptyString(payload.rawText)) {
    return sendJson(res, 400, { error: 'invalid_payload' });
  }

  if (action === 'feynman' && !isNonEmptyString(payload.learnerExplanation)) {
    return sendJson(res, 400, { error: 'invalid_payload' });
  }

  const languageCode = normalizeLanguageCode(payload.language);

  if (!apiKey) {
    return sendJson(res, 503, { error: 'missing_api_key', language: languageCode });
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
      return sendJson(res, 429, { error: 'rate_limited' });
    }

    if (upstreamRes.status === 401 || upstreamRes.status === 403) {
      return sendJson(res, 502, { error: 'upstream_auth_error' });
    }

    if (!upstreamRes.ok) {
      return sendJson(res, 502, {
        error: 'upstream_error',
        status: upstreamRes.status,
      });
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
      return sendJson(res, 502, { error: 'invalid_upstream_schema' });
    }

    return sendJson(res, 200, { data: parsed, model, language: languageCode });
  } catch (error) {
    if (error && error.name === 'AbortError') {
      return sendJson(res, 502, { error: 'upstream_timeout' });
    }
    return sendJson(res, 502, { error: 'upstream_network_error' });
  } finally {
    clearTimeout(timeoutId);
  }
}
