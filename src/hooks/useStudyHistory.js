import { useCallback, useEffect, useMemo, useState } from 'react';
import { rankWeakTopics } from '../utils/spacedRepetition';

export const HISTORY_STORAGE_KEY = 'klarread_history';

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function createSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `kr-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function sanitizeSession(raw) {
  if (!raw || typeof raw !== 'object') return null;

  const id = typeof raw.id === 'string' && raw.id.trim() ? raw.id : null;
  if (!id) return null;

  const title =
    typeof raw.title === 'string' && raw.title.trim()
      ? raw.title.trim()
      : 'Untitled Study Material';
  const category =
    typeof raw.category === 'string' && raw.category.trim()
      ? raw.category.trim()
      : 'General';

  const now = new Date().toISOString();
  const createdAt = typeof raw.createdAt === 'string' ? raw.createdAt : now;
  const updatedAt = typeof raw.updatedAt === 'string' ? raw.updatedAt : createdAt;

  const wordCount =
    typeof raw.wordCount === 'number' && Number.isFinite(raw.wordCount) && raw.wordCount >= 0
      ? Math.round(raw.wordCount)
      : 0;
  const focusSeconds =
    typeof raw.focusSeconds === 'number' && Number.isFinite(raw.focusSeconds) && raw.focusSeconds >= 0
      ? Math.round(raw.focusSeconds)
      : 0;
  const flashcardsReviewed =
    typeof raw.flashcardsReviewed === 'number' &&
    Number.isFinite(raw.flashcardsReviewed) &&
    raw.flashcardsReviewed >= 0
      ? Math.round(raw.flashcardsReviewed)
      : 0;
  const feynmanChecks =
    typeof raw.feynmanChecks === 'number' &&
    Number.isFinite(raw.feynmanChecks) &&
    raw.feynmanChecks >= 0
      ? Math.round(raw.feynmanChecks)
      : 0;
  const hasValidFeynmanScore =
    typeof raw.lastFeynmanScorePct === 'number' &&
    Number.isFinite(raw.lastFeynmanScorePct);

  const hasValidQuiz =
    typeof raw.quizScorePct === 'number' &&
    Number.isFinite(raw.quizScorePct) &&
    typeof raw.quizCorrect === 'number' &&
    typeof raw.quizTotal === 'number' &&
    raw.quizTotal > 0;

  return {
    id,
    title,
    category,
    wordCount,
    createdAt,
    updatedAt,
    focusSeconds,
    quizScorePct: hasValidQuiz ? Math.min(100, Math.max(0, Math.round(raw.quizScorePct))) : null,
    quizCorrect: hasValidQuiz ? Math.max(0, Math.round(raw.quizCorrect)) : null,
    quizTotal: hasValidQuiz ? Math.max(1, Math.round(raw.quizTotal)) : null,
    quizCompletedAt: hasValidQuiz && typeof raw.quizCompletedAt === 'string' ? raw.quizCompletedAt : null,
    flashcardsReviewed,
    feynmanChecks,
    lastFeynmanScorePct: hasValidFeynmanScore
      ? Math.min(100, Math.max(0, Math.round(raw.lastFeynmanScorePct)))
      : null,
  };
}

function readStoredHistory() {
  try {
    const serialized = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!serialized) return [];
    const parsed = JSON.parse(serialized);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeSession).filter(Boolean);
  } catch {
    return [];
  }
}

export function useStudyHistory() {
  const [sessions, setSessions] = useState(readStoredHistory);

  useEffect(() => {
    try {
      window.localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(sessions));
    } catch {
      // Ignore storage quota or private-browsing errors gracefully.
    }
  }, [sessions]);

  const recordMaterialSession = useCallback((pack, rawText = '') => {
    const id = createSessionId();
    const now = new Date().toISOString();
    const wordCount =
      typeof pack?.wordCount === 'number' && pack.wordCount > 0
        ? pack.wordCount
        : countWords(rawText);

    const nextSession = {
      id,
      title: pack?.title || 'Untitled Study Material',
      category: pack?.category || pack?.discipline || 'General',
      wordCount,
      createdAt: now,
      updatedAt: now,
      focusSeconds: 0,
      quizScorePct: null,
      quizCorrect: null,
      quizTotal: null,
      quizCompletedAt: null,
      flashcardsReviewed: 0,
      feynmanChecks: 0,
      lastFeynmanScorePct: null,
    };

    setSessions((prev) => [nextSession, ...prev]);
    return id;
  }, []);

  const recordQuizResult = useCallback((sessionId, correct, total) => {
    if (!sessionId || !total || total <= 0) return;
    const now = new Date().toISOString();
    const scorePct = Math.min(100, Math.max(0, Math.round((correct / total) * 100)));

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              quizCorrect: correct,
              quizTotal: total,
              quizScorePct: scorePct,
              quizCompletedAt: now,
              updatedAt: now,
            }
          : session
      )
    );
  }, []);

  const recordFlashcardReview = useCallback((sessionId) => {
    if (!sessionId) return;
    const now = new Date().toISOString();

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              flashcardsReviewed: session.flashcardsReviewed + 1,
              updatedAt: now,
            }
          : session
      )
    );
  }, []);

  const recordFeynmanResult = useCallback((sessionId, scorePct) => {
    if (!sessionId || typeof scorePct !== 'number' || !Number.isFinite(scorePct)) {
      return;
    }
    const clampedScore = Math.min(100, Math.max(0, Math.round(scorePct)));
    const now = new Date().toISOString();

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              feynmanChecks: (session.feynmanChecks || 0) + 1,
              lastFeynmanScorePct: clampedScore,
              updatedAt: now,
            }
          : session
      )
    );
  }, []);

  const addFocusSeconds = useCallback((sessionId, seconds) => {
    if (!sessionId || !seconds || seconds <= 0) return;
    const increment = Math.round(seconds);
    if (increment <= 0) return;
    const now = new Date().toISOString();

    setSessions((prev) =>
      prev.map((session) =>
        session.id === sessionId
          ? {
              ...session,
              focusSeconds: session.focusSeconds + increment,
              updatedAt: now,
            }
          : session
      )
    );
  }, []);

  const clearHistory = useCallback(() => {
    setSessions([]);
  }, []);

  const metrics = useMemo(() => {
    const totalMaterials = sessions.length;
    const completedQuizzes = sessions.filter(
      (s) => typeof s.quizScorePct === 'number' && Number.isFinite(s.quizScorePct)
    );
    const averageQuizScore =
      completedQuizzes.length > 0
        ? Math.round(
            completedQuizzes.reduce((sum, s) => sum + s.quizScorePct, 0) /
              completedQuizzes.length
          )
        : null;

    const totalFocusSeconds = sessions.reduce(
      (sum, s) => sum + (s.focusSeconds || 0),
      0
    );
    const totalFocusMinutes = Math.floor(totalFocusSeconds / 60);
    const totalFlashcardsReviewed = sessions.reduce(
      (sum, s) => sum + (s.flashcardsReviewed || 0),
      0
    );
    const totalFeynmanChecks = sessions.reduce(
      (sum, s) => sum + (s.feynmanChecks || 0),
      0
    );
    const weakTopics = rankWeakTopics(sessions);

    return {
      totalMaterials,
      averageQuizScore,
      totalFocusSeconds,
      totalFocusMinutes,
      totalFlashcardsReviewed,
      totalFeynmanChecks,
      weakTopics,
    };
  }, [sessions]);

  return {
    sessions,
    ...metrics,
    recordMaterialSession,
    recordQuizResult,
    recordFlashcardReview,
    recordFeynmanResult,
    addFocusSeconds,
    clearHistory,
  };
}
