export const SUPPORTED_LANGUAGES = [
  {
    code: 'en',
    label: 'English',
    nativeName: 'English',
    bcp47: 'en-US',
    dir: 'ltr',
    supportsBionic: true,
  },
  {
    code: 'id',
    label: 'Bahasa Indonesia',
    nativeName: 'Bahasa Indonesia',
    bcp47: 'id-ID',
    dir: 'ltr',
    supportsBionic: true,
  },
  {
    code: 'fr',
    label: 'Français',
    nativeName: 'Français',
    bcp47: 'fr-FR',
    dir: 'ltr',
    supportsBionic: true,
  },
  {
    code: 'es',
    label: 'Español',
    nativeName: 'Español',
    bcp47: 'es-ES',
    dir: 'ltr',
    supportsBionic: true,
  },
  {
    code: 'ar',
    label: 'العربية',
    nativeName: 'العربية',
    bcp47: 'ar-SA',
    dir: 'rtl',
    supportsBionic: false,
  },
  {
    code: 'ru',
    label: 'Русский',
    nativeName: 'Русский',
    bcp47: 'ru-RU',
    dir: 'ltr',
    supportsBionic: true,
  },
  {
    code: 'zh',
    label: '中文',
    nativeName: '中文',
    bcp47: 'zh-CN',
    dir: 'ltr',
    supportsBionic: false,
  },
];

const LANGUAGE_MAP = new Map(SUPPORTED_LANGUAGES.map((lang) => [lang.code, lang]));

export const ALLOWED_LANGUAGE_CODES = new Set(LANGUAGE_MAP.keys());

export function normalizeLanguageCode(code) {
  if (typeof code === 'string') {
    const normalized = code.trim().toLowerCase();
    if (LANGUAGE_MAP.has(normalized)) return normalized;
  }
  return 'en';
}

export function getLanguageConfig(code) {
  return LANGUAGE_MAP.get(normalizeLanguageCode(code)) || SUPPORTED_LANGUAGES[0];
}

const LATIN_STOPWORDS = {
  en: new Set([
    'the', 'is', 'are', 'was', 'were', 'be', 'been', 'being', 'and', 'or',
    'of', 'to', 'in', 'that', 'this', 'these', 'those', 'for', 'with', 'from',
    'by', 'on', 'as', 'which', 'what', 'when', 'where', 'not', 'an', 'has',
    'have', 'had', 'can', 'will', 'would', 'they', 'their', 'its', 'into',
  ]),
  id: new Set([
    'yang', 'dan', 'di', 'ke', 'dari', 'untuk', 'dengan', 'pada', 'adalah',
    'ini', 'itu', 'atau', 'dalam', 'tidak', 'akan', 'juga', 'sebagai',
    'dapat', 'oleh', 'karena', 'bahwa', 'tersebut', 'sebuah', 'atau', 'antara',
    'lebih', 'saat', 'secara', 'merupakan', 'jika', 'namun', 'serta',
  ]),
  fr: new Set([
    'le', 'la', 'les', 'de', 'des', 'du', 'un', 'une', 'et', 'est', 'sont',
    'dans', 'pour', 'que', 'qui', 'sur', 'avec', 'pas', 'plus', 'par', 'ce',
    'cette', 'ces', 'nous', 'vous', 'ils', 'elles', 'mais', 'ou', 'dont',
    'comme', 'au', 'aux', 'être', 'avoir', 'entre', 'sans',
  ]),
  es: new Set([
    'el', 'la', 'los', 'las', 'de', 'del', 'y', 'o', 'en', 'que', 'un', 'una',
    'unos', 'unas', 'por', 'con', 'para', 'es', 'son', 'como', 'pero', 'más',
    'sus', 'entre', 'sobre', 'este', 'esta', 'estos', 'estas', 'sin', 'también',
    'cuando', 'donde', 'ser', 'estar', 'desde',
  ]),
};

/**
 * Pure client-side heuristic language detector (zero API calls).
 * Supports Arabic, Cyrillic, CJK (zh), Indonesian, French, Spanish, and English.
 * Returns null if input is under 10 words (or 10 CJK characters) or ambiguous.
 *
 * @param {string} text
 * @returns {string | null}
 */
export function detectLanguageLocally(text) {
  const raw = String(text || '').trim();
  if (!raw) return null;

  const nonWhitespaceChars = raw.replace(/\s+/g, '');
  if (nonWhitespaceChars.length === 0) return null;

  const cjkMatches = raw.match(/[\u4E00-\u9FFF]/g) || [];
  if (cjkMatches.length >= 10 && cjkMatches.length / nonWhitespaceChars.length >= 0.25) {
    return 'zh';
  }

  const words = raw.split(/\s+/).filter(Boolean);
  if (words.length < 10) {
    return null;
  }

  const arabicMatches = raw.match(/[\u0600-\u06FF]/g) || [];
  if (arabicMatches.length >= 15 && arabicMatches.length / nonWhitespaceChars.length >= 0.25) {
    return 'ar';
  }

  const cyrillicMatches = raw.match(/[\u0400-\u04FF]/g) || [];
  if (cyrillicMatches.length >= 15 && cyrillicMatches.length / nonWhitespaceChars.length >= 0.25) {
    return 'ru';
  }

  // Latin-script scoring across en, id, fr, es
  const tokens = raw
    .toLowerCase()
    .replace(/[^\p{L}\s]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean);

  if (tokens.length < 10) {
    return null;
  }

  const scores = { en: 0, id: 0, fr: 0, es: 0 };

  for (const token of tokens) {
    if (LATIN_STOPWORDS.en.has(token)) scores.en += 2;
    if (LATIN_STOPWORDS.id.has(token)) scores.id += 2;
    if (LATIN_STOPWORDS.fr.has(token)) scores.fr += 2;
    if (LATIN_STOPWORDS.es.has(token)) scores.es += 2;
  }

  // Distinctive diacritic cues (excluding shared 'é' so Spanish words don't boost French)
  const frenchDiacritics = raw.match(/[àâçèêëîïôùûüÿœæ]/gi) || [];
  const spanishSpecific = raw.match(/[ñ¿¡áíóú]/gi) || [];

  if (frenchDiacritics.length > 0) {
    scores.fr += Math.min(12, frenchDiacritics.length * 2);
  }
  if (spanishSpecific.length > 0) {
    scores.es += Math.min(12, spanishSpecific.length * 2);
  }

  // Extra boost for uniquely characteristic words (ç/à/où vs ñ/y/pero vs yang/tidak/dengan)
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const [bestCode, bestScore] = sorted[0];
  const [, secondScore] = sorted[1];

  if (bestScore < 4) return null;
  if (bestScore - secondScore < 2) return null;

  return bestCode;
}
