import { useEffect, useRef, useState } from 'react';
import {
  Award,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RotateCcw,
  XCircle,
} from 'lucide-react';

export default function QuizPanel({
  questions = [],
  contentDir = 'ltr',
  onQuizComplete,
}) {
  const [currentQuestionIdx, setCurrentQuestionIdx] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState({});
  const loggedAttemptRef = useRef(false);

  // Reset local quiz state when the material changes
  useEffect(() => {
    setCurrentQuestionIdx(0);
    setSelectedAnswers({});
    loggedAttemptRef.current = false;
  }, [questions]);

  const activeQuestion = questions[currentQuestionIdx];
  const answeredCount = Object.keys(selectedAnswers).length;
  const totalQuestions = questions.length;
  const isComplete = totalQuestions > 0 && answeredCount === totalQuestions;

  const correctCount = questions.reduce(
    (sum, q) => (selectedAnswers[q.id] === q.correctIndex ? sum + 1 : sum),
    0
  );
  const scorePct =
    totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;

  useEffect(() => {
    if (isComplete && !loggedAttemptRef.current) {
      loggedAttemptRef.current = true;
      onQuizComplete?.(correctCount, totalQuestions);
    }
  }, [isComplete, correctCount, totalQuestions, onQuizComplete]);

  function handleSelectAnswer(questionId, optionIndex) {
    setSelectedAnswers((prev) => {
      if (prev[questionId] !== undefined) return prev;
      return { ...prev, [questionId]: optionIndex };
    });
  }

  function handleResetQuiz() {
    setSelectedAnswers({});
    setCurrentQuestionIdx(0);
    loggedAttemptRef.current = false;
  }

  if (!activeQuestion) {
    return (
      <div
        id="study-panel-quiz"
        role="tabpanel"
        aria-labelledby="study-tab-quiz"
        className="p-6 text-sm text-[#5A5F66]"
      >
        No quiz questions are available for this material.
      </div>
    );
  }

  return (
    <div
      id="study-panel-quiz"
      role="tabpanel"
      aria-labelledby="study-tab-quiz"
      className="p-6"
    >
      {/* Quiz Progress & Score */}
      <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-[#E2E4E8]">
        <span className="text-xs font-medium text-[#5A5F66] tabular-nums">
          Question {String(currentQuestionIdx + 1).padStart(2, '0')} /{' '}
          {String(totalQuestions).padStart(2, '0')}
        </span>

        <div className="flex items-center gap-3">
          <span className="text-xs font-semibold text-[#111214] tabular-nums">
            Score: {correctCount} / {totalQuestions}
          </span>
          {answeredCount > 0 && (
            <button
              type="button"
              onClick={handleResetQuiz}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#5A5F66] hover:text-[#111214] transition-colors duration-75"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          )}
        </div>
      </div>

      {/* Final Score Card Banner when all questions are answered */}
      {isComplete && (
        <div
          role="status"
          aria-live="polite"
          className="mb-5 p-4 border border-[#0F766E] rounded-sm bg-[#0F766E]/[0.05] flex flex-wrap items-center justify-between gap-3"
        >
          <div className="flex items-center gap-3">
            <Award className="w-5 h-5 text-[#0F766E] shrink-0" aria-hidden="true" />
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.05em] text-[#0F766E]">
                Quiz Complete · Recorded to Insights
              </p>
              <p className="text-sm font-semibold text-[#111214] tabular-nums mt-0.5">
                Final Score: {scorePct}% ({correctCount} / {totalQuestions} correct)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleResetQuiz}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Retake Quiz</span>
          </button>
        </div>
      )}

      {/* Question Prompt */}
      <h2
        dir={contentDir}
        className="font-display text-base font-semibold text-[#111214] leading-snug mb-4"
      >
        {activeQuestion.question}
      </h2>

      {/* Options */}
      <div className="space-y-2.5" role="radiogroup" aria-label="Quiz options">
        {activeQuestion.options.map((optionText, optionIdx) => {
          const chosenIdx = selectedAnswers[activeQuestion.id];
          const hasAnswered = chosenIdx !== undefined;
          const isChosen = chosenIdx === optionIdx;
          const isCorrect = optionIdx === activeQuestion.correctIndex;

          let stateClasses =
            'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]';
          if (hasAnswered) {
            if (isCorrect) {
              stateClasses =
                'border-[#0F766E] bg-[#0F766E]/[0.06] text-[#111214]';
            } else if (isChosen) {
              stateClasses =
                'border-[#B91C1C] bg-[#B91C1C]/[0.05] text-[#111214]';
            } else {
              stateClasses = 'border-[#E2E4E8] bg-[#FFFFFF] text-[#5A5F66]';
            }
          }

          return (
            <button
              key={optionIdx}
              type="button"
              disabled={hasAnswered}
              onClick={() => handleSelectAnswer(activeQuestion.id, optionIdx)}
              className={`w-full text-left p-3.5 border rounded-sm text-sm leading-snug flex items-start justify-between gap-3 transition-colors duration-75 ${stateClasses}`}
            >
              <span className="flex items-start gap-2.5 min-w-0 flex-1">
                <span className="text-xs font-semibold text-[#5A5F66] tabular-nums mt-0.5 shrink-0">
                  {String.fromCharCode(65 + optionIdx)}.
                </span>
                <span dir={contentDir} className="flex-1">
                  {optionText}
                </span>
              </span>

              {hasAnswered && isCorrect && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#0F766E] shrink-0 mt-0.5">
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Correct</span>
                </span>
              )}
              {hasAnswered && isChosen && !isCorrect && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#B91C1C] shrink-0 mt-0.5">
                  <XCircle className="w-4 h-4" aria-hidden="true" />
                  <span>Incorrect</span>
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Rationale */}
      {selectedAnswers[activeQuestion.id] !== undefined && (
        <div
          role="status"
          className="mt-4 p-3.5 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/60 text-xs leading-relaxed text-[#111214]"
        >
          <span className="font-semibold text-[#0F766E] uppercase tracking-[0.04em] mr-1.5">
            Rationale:
          </span>
          <span dir={contentDir}>{activeQuestion.rationale}</span>
        </div>
      )}

      {/* Question Stepper */}
      <div className="mt-6 pt-4 border-t border-[#E2E4E8] flex items-center justify-between gap-2">
        <button
          type="button"
          disabled={currentQuestionIdx === 0}
          onClick={() => setCurrentQuestionIdx((i) => Math.max(0, i - 1))}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E4E8] rounded-sm text-[#111214] disabled:opacity-40 hover:bg-[#F4F5F6] transition-colors duration-75"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <div className="flex items-center gap-1">
          {questions.map((q, idx) => (
            <button
              key={q.id}
              type="button"
              onClick={() => setCurrentQuestionIdx(idx)}
              aria-label={`Go to question ${idx + 1}`}
              className={`w-7 h-7 text-xs font-medium border rounded-sm tabular-nums transition-colors duration-75 ${
                idx === currentQuestionIdx
                  ? 'border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]'
                  : selectedAnswers[q.id] !== undefined
                  ? 'border-[#0F766E]/40 text-[#0F766E] bg-[#FFFFFF]'
                  : 'border-[#E2E4E8] text-[#5A5F66] bg-[#FFFFFF] hover:bg-[#F4F5F6]'
              }`}
            >
              {idx + 1}
            </button>
          ))}
        </div>

        <button
          type="button"
          disabled={currentQuestionIdx === totalQuestions - 1}
          onClick={() =>
            setCurrentQuestionIdx((i) => Math.min(totalQuestions - 1, i + 1))
          }
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E4E8] rounded-sm text-[#111214] disabled:opacity-40 hover:bg-[#F4F5F6] transition-colors duration-75"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
