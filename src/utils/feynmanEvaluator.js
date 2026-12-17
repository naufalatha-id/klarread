// Pure, deterministic local Feynman explanation evaluator (FR-10 Demo Mode / offline fallback).

const ENGLISH_STOPWORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and',
  'any', 'are', 'as', 'at', 'be', 'because', 'been', 'before', 'being', 'below',
  'between', 'both', 'but', 'by', 'can', 'could', 'did', 'do', 'does', 'doing',
  'down', 'during', 'each', 'few', 'for', 'from', 'further', 'had', 'has', 'have',
  'having', 'he', 'her', 'here', 'hers', 'herself', 'him', 'himself', 'his', 'how',
  'i', 'if', 'in', 'into', 'is', 'it', 'its', 'itself', 'just', 'like', 'may',
  'me', 'might', 'more', 'most', 'must', 'my', 'myself', 'no', 'nor', 'not', 'now',
  'of', 'off', 'on', 'once', 'only', 'or', 'other', 'our', 'ours', 'ourselves',
  'out', 'over', 'own', 'same', 'she', 'should', 'so', 'some', 'such', 'than',
  'that', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'these',
  'they', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very',
  'was', 'we', 'were', 'what', 'when', 'where', 'which', 'while', 'who', 'whom',
  'why', 'will', 'with', 'would', 'you', 'your', 'yours', 'yourself', 'yourselves',
  'means', 'basically', 'example', 'thing', 'things', 'helps', 'using', 'used',
]);

function normalizeText(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]+/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function extractKeywords(text) {
  const normalized = normalizeText(text);
  if (!normalized) return [];

  return normalized
    .split(' ')
    .filter((token) => token.length >= 3 && !ENGLISH_STOPWORDS.has(token));
}

function extractBigrams(tokens) {
  const bigrams = new Set();
  for (let i = 0; i < tokens.length - 1; i += 1) {
    bigrams.add(`${tokens[i]} ${tokens[i + 1]}`);
  }
  return bigrams;
}

function formatPointLabel(point) {
  const clean = String(point || '').trim();
  if (clean.length <= 76) return clean;
  return `${clean.slice(0, 73).trim()}…`;
}

/**
 * Evaluates a learner's Feynman explanation locally against key summary takeaways and glossary terms.
 *
 * @param {{ summaryPoints?: string[], glossary?: Array<{ term: string, definition?: string }>, learnerExplanation: string }} params
 * @returns {{ scorePct: number, coveredConcepts: string[], missedConcepts: string[], feedback: string, mode: 'demo' }}
 */
export function evaluateFeynmanLocally({
  summaryPoints = [],
  glossary = [],
  learnerExplanation = '',
}) {
  const normalizedExplanation = normalizeText(learnerExplanation);
  const rawWordCount = normalizedExplanation
    ? normalizedExplanation.split(' ').length
    : 0;
  const learnerTokens = extractKeywords(learnerExplanation);
  const learnerTokenSet = new Set(learnerTokens);
  const learnerBigrams = extractBigrams(learnerTokens);

  const coveredConcepts = [];
  const missedConcepts = [];
  const seenLabels = new Set();

  // 1. Evaluate Glossary Terms
  for (const item of glossary) {
    if (!item || typeof item.term !== 'string') continue;
    const termLabel = item.term.trim();
    if (!termLabel || seenLabels.has(termLabel.toLowerCase())) continue;
    seenLabels.add(termLabel.toLowerCase());

    const normalizedTerm = normalizeText(termLabel);
    const termKeywords = extractKeywords(termLabel);
    const defKeywords = extractKeywords(item.definition || '');

    const exactPhraseHit =
      normalizedTerm.length > 0 && normalizedExplanation.includes(normalizedTerm);

    const matchedTermWords = termKeywords.filter((kw) =>
      learnerTokenSet.has(kw)
    ).length;
    const matchedDefWords = defKeywords.filter((kw) =>
      learnerTokenSet.has(kw)
    ).length;

    const isCovered =
      exactPhraseHit ||
      (termKeywords.length > 0 &&
        matchedTermWords >= Math.ceil(termKeywords.length * 0.5)) ||
      matchedDefWords >= 3;

    if (isCovered) {
      coveredConcepts.push(termLabel);
    } else {
      missedConcepts.push(termLabel);
    }
  }

  // 2. Evaluate Summary Points
  for (const point of summaryPoints) {
    if (typeof point !== 'string' || !point.trim()) continue;
    const label = formatPointLabel(point);
    const labelKey = label.toLowerCase();
    if (seenLabels.has(labelKey)) continue;
    seenLabels.add(labelKey);

    const pointKeywords = Array.from(new Set(extractKeywords(point)));
    const pointBigrams = extractBigrams(pointKeywords);

    let bigramHits = 0;
    for (const bg of pointBigrams) {
      if (learnerBigrams.has(bg)) bigramHits += 1;
    }

    const matchedCount = pointKeywords.filter((kw) =>
      learnerTokenSet.has(kw)
    ).length;
    const requiredMatches =
      pointKeywords.length <= 3 ? 1 : Math.max(2, Math.ceil(pointKeywords.length * 0.32));

    if (bigramHits >= 1 || matchedCount >= requiredMatches) {
      coveredConcepts.push(label);
    } else {
      missedConcepts.push(label);
    }
  }

  const totalConcepts = coveredConcepts.length + missedConcepts.length;

  if (rawWordCount === 0) {
    return {
      scorePct: 0,
      coveredConcepts: [],
      missedConcepts,
      feedback:
        'No explanation provided yet. Explain the core idea in plain language (at least 12 words) to measure what you recall.',
      mode: 'demo',
    };
  }

  let scorePct = 0;
  if (totalConcepts > 0) {
    const coverageRatio = coveredConcepts.length / totalConcepts;
    scorePct = Math.round(coverageRatio * 100);
  } else {
    scorePct = Math.min(75, rawWordCount * 3);
  }

  // Cap score sensibly when explanation is too brief to demonstrate full understanding
  if (rawWordCount < 12) {
    scorePct = Math.min(scorePct, 25);
  } else if (rawWordCount < 22) {
    scorePct = Math.min(scorePct, 65);
  }

  scorePct = Math.min(100, Math.max(0, scorePct));

  let feedback = '';
  if (rawWordCount < 12) {
    feedback =
      'Your explanation is still very brief. Try expanding it to at least two or three clear sentences describing how the core mechanism works and why it matters.';
  } else if (coveredConcepts.length === 0) {
    feedback =
      'Good effort putting the topic into your own words, though key terminology and takeaways were missed. Revisit the highlighted concepts below and try connecting them with a simple analogy.';
  } else if (missedConcepts.length === 0) {
    feedback =
      'Strong Feynman check: you explained the core takeaways and key terminology clearly in plain language without relying on jargon.';
  } else {
    const nextFocus = missedConcepts.slice(0, 2).join('; ');
    feedback = `Solid recall on ${coveredConcepts.length} of ${totalConcepts} key concepts. To strengthen your mastery, clarify ${nextFocus} in your next pass.`;
  }

  return {
    scorePct,
    coveredConcepts,
    missedConcepts,
    feedback,
    mode: 'demo',
  };
}
