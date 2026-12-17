// Pure spaced-repetition and weak-topic ranking utilities (SKPL Section 6.3).
// Mastery scale: 0 (hardest / urgent review) to 100 (mastered / deferred).

const DEFAULT_DIFFICULTY_SCORE = 50;

function clampScore(score) {
  return Math.min(100, Math.max(0, Math.round(score)));
}

/**
 * Attaches spaced-repetition metadata to a raw flashcard deck.
 *
 * @param {Array<{ id: string, front: string, back: string }>} cards
 * @returns {Array<object>}
 */
export function initializeDeck(cards = []) {
  return cards.map((card, index) => ({
    ...card,
    difficultyScore:
      typeof card.difficultyScore === 'number'
        ? clampScore(card.difficultyScore)
        : DEFAULT_DIFFICULTY_SCORE,
    reviewCount: typeof card.reviewCount === 'number' ? card.reviewCount : 0,
    lastRating: card.lastRating ?? null,
    originalIndex: typeof card.originalIndex === 'number' ? card.originalIndex : index,
  }));
}

/**
 * Recalculates a card's difficultyScore based on learner self-rating ('again' | 'hard' | 'easy').
 * Lower scores represent higher review priority.
 *
 * @param {object} card
 * @param {'again' | 'hard' | 'easy'} rating
 * @returns {object}
 */
export function rateFlashcard(card, rating) {
  const normalized = String(rating || '').toLowerCase();
  const currentScore =
    typeof card.difficultyScore === 'number'
      ? card.difficultyScore
      : DEFAULT_DIFFICULTY_SCORE;

  let nextScore = currentScore;

  if (normalized === 'again') {
    // Drop sharply and cap into the urgent zone so it surfaces near the front.
    nextScore = Math.min(30, currentScore - 30);
  } else if (normalized === 'hard') {
    nextScore = currentScore - 10;
  } else if (normalized === 'easy') {
    nextScore = currentScore + 25;
  }

  return {
    ...card,
    difficultyScore: clampScore(nextScore),
    reviewCount: (typeof card.reviewCount === 'number' ? card.reviewCount : 0) + 1,
    lastRating: ['again', 'hard', 'easy'].includes(normalized)
      ? normalized
      : card.lastRating ?? null,
  };
}

/**
 * Returns a new flashcard array sorted in O(n log n) ascending by difficultyScore
 * (lowest mastery / highest priority first), breaking ties by reviewCount and originalIndex.
 *
 * @param {Array<object>} cards
 * @returns {Array<object>}
 */
export function sortDeckByPriority(cards = []) {
  return [...cards].sort((a, b) => {
    const scoreDiff = (a.difficultyScore ?? 50) - (b.difficultyScore ?? 50);
    if (scoreDiff !== 0) return scoreDiff;

    const reviewDiff = (a.reviewCount ?? 0) - (b.reviewCount ?? 0);
    if (reviewDiff !== 0) return reviewDiff;

    return (a.originalIndex ?? 0) - (b.originalIndex ?? 0);
  });
}

/**
 * Returns a human-readable mastery badge label for a card's difficultyScore.
 *
 * @param {number} score
 * @returns {'Needs Review' | 'Learning' | 'Mastered'}
 */
export function getMasteryLabel(score) {
  if (score < 40) return 'Needs Review';
  if (score < 70) return 'Learning';
  return 'Mastered';
}

/**
 * Aggregates completed quiz sessions by topic/category and returns sorted topic summaries
 * with the lowest average quiz score first for Weak-Topic Alerts.
 *
 * @param {Array<object>} sessions
 * @returns {Array<{ category: string, averageScore: number, quizCount: number, sessionCount: number, lowestScore: number, lastStudiedAt: string | null }>}
 */
export function rankWeakTopics(sessions = []) {
  const buckets = new Map();

  for (const session of sessions) {
    if (!session || typeof session !== 'object') continue;
    const category =
      typeof session.category === 'string' && session.category.trim()
        ? session.category.trim()
        : 'General';

    if (!buckets.has(category)) {
      buckets.set(category, {
        category,
        scoreSum: 0,
        quizCount: 0,
        sessionCount: 0,
        lowestScore: Infinity,
        lastStudiedAt: null,
      });
    }

    const bucket = buckets.get(category);
    bucket.sessionCount += 1;

    const timestamp = session.updatedAt || session.createdAt || null;
    if (timestamp && (!bucket.lastStudiedAt || timestamp > bucket.lastStudiedAt)) {
      bucket.lastStudiedAt = timestamp;
    }

    if (typeof session.quizScorePct === 'number' && Number.isFinite(session.quizScorePct)) {
      bucket.scoreSum += session.quizScorePct;
      bucket.quizCount += 1;
      bucket.lowestScore = Math.min(bucket.lowestScore, session.quizScorePct);
    }
  }

  const summaries = [];
  for (const bucket of buckets.values()) {
    if (bucket.quizCount === 0) continue;
    summaries.push({
      category: bucket.category,
      averageScore: Math.round(bucket.scoreSum / bucket.quizCount),
      quizCount: bucket.quizCount,
      sessionCount: bucket.sessionCount,
      lowestScore: bucket.lowestScore,
      lastStudiedAt: bucket.lastStudiedAt,
    });
  }

  return summaries.sort((a, b) => {
    if (a.averageScore !== b.averageScore) {
      return a.averageScore - b.averageScore;
    }
    if (b.quizCount !== a.quizCount) {
      return b.quizCount - a.quizCount;
    }
    return a.category.localeCompare(b.category);
  });
}
