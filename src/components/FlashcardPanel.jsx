import { useEffect, useState } from 'react';
import { ChevronLeft, ChevronRight, ListOrdered, RotateCcw } from 'lucide-react';
import {
  getMasteryLabel,
  initializeDeck,
  rateFlashcard,
  sortDeckByPriority,
} from '../utils/spacedRepetition';

const RATING_LABELS = {
  again: 'Again',
  hard: 'Hard',
  easy: 'Easy',
};

function getMasteryBadgeStyle(label) {
  if (label === 'Needs Review') {
    return 'border-[#B91C1C]/40 bg-[#B91C1C]/[0.06] text-[#991B1B]';
  }
  if (label === 'Mastered') {
    return 'border-[#0F766E]/50 bg-[#0F766E]/[0.08] text-[#0F766E]';
  }
  return 'border-[#E2E4E8] bg-[#F4F5F6] text-[#111214]';
}

export default function FlashcardPanel({
  cards = [],
  contentDir = 'ltr',
  onCardReviewed,
}) {
  const [deck, setDeck] = useState(() => sortDeckByPriority(initializeDeck(cards)));
  const [currentCardIdx, setCurrentCardIdx] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [statusFeedback, setStatusFeedback] = useState('');
  const [showQueue, setShowQueue] = useState(false);

  // Reinitialize deck when study material changes
  useEffect(() => {
    setDeck(sortDeckByPriority(initializeDeck(cards)));
    setCurrentCardIdx(0);
    setIsFlipped(false);
    setStatusFeedback('');
  }, [cards]);

  const activeCard = deck[currentCardIdx];

  if (!activeCard) {
    return (
      <div
        id="study-panel-flashcards"
        role="tabpanel"
        aria-labelledby="study-tab-flashcards"
        className="p-6 text-sm text-[#5A5F66]"
      >
        No flashcards are available for this material.
      </div>
    );
  }

  const masteryLabel = getMasteryLabel(activeCard.difficultyScore);

  function handleCardStep(nextIndex) {
    setIsFlipped(false);
    setCurrentCardIdx(nextIndex);
  }

  function handleRateCard(ratingKey) {
    const ratedCard = rateFlashcard(activeCard, ratingKey);
    const updatedDeck = deck.map((card) =>
      card.id === ratedCard.id ? ratedCard : card
    );
    const sortedDeck = sortDeckByPriority(updatedDeck);
    const newPosition = sortedDeck.findIndex((card) => card.id === ratedCard.id) + 1;

    setDeck(sortedDeck);
    setIsFlipped(false);
    onCardReviewed?.();

    const label = RATING_LABELS[ratingKey];
    if (newPosition === 1) {
      setStatusFeedback(`Marked "${label}" — prioritized at #1 in review queue.`);
    } else if (newPosition === sortedDeck.length) {
      setStatusFeedback(`Marked "${label}" — moved to #${newPosition} in review queue.`);
    } else {
      setStatusFeedback(`Marked "${label}" — queued at position #${newPosition}.`);
    }

    // Surface the next highest-priority card (advancing past the just-rated card when > 1 card exists)
    if (sortedDeck.length > 1 && sortedDeck[0].id === ratedCard.id) {
      setCurrentCardIdx(1);
    } else {
      setCurrentCardIdx(0);
    }
  }

  function handleResetDeck() {
    setDeck(sortDeckByPriority(initializeDeck(cards)));
    setCurrentCardIdx(0);
    setIsFlipped(false);
    setStatusFeedback('Deck mastery reset to baseline order.');
  }

  return (
    <div
      id="study-panel-flashcards"
      role="tabpanel"
      aria-labelledby="study-tab-flashcards"
      className="p-6"
    >
      {/* Header Metadata & Mastery Badge */}
      <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-5 border-b border-[#E2E4E8]">
        <div className="flex items-center gap-2.5">
          <span className="text-xs font-medium text-[#5A5F66] tabular-nums">
            Card {String(currentCardIdx + 1).padStart(2, '0')} /{' '}
            {String(deck.length).padStart(2, '0')}
          </span>
          <span
            className={`text-[11px] font-medium px-2 py-0.5 border rounded-sm ${getMasteryBadgeStyle(
              masteryLabel
            )}`}
          >
            {masteryLabel}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-expanded={showQueue}
            onClick={() => setShowQueue((prev) => !prev)}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5A5F66] hover:text-[#111214] transition-colors duration-75"
          >
            <ListOrdered className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{showQueue ? 'Hide Queue' : 'Queue Order'}</span>
          </button>

          <button
            type="button"
            onClick={handleResetDeck}
            className="inline-flex items-center gap-1 text-xs font-medium text-[#5A5F66] hover:text-[#111214] transition-colors duration-75"
          >
            <RotateCcw className="w-3 h-3" aria-hidden="true" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Flip Card */}
      <button
        type="button"
        aria-pressed={isFlipped}
        aria-label={
          isFlipped
            ? `Flashcard answer: ${activeCard.back}. Press Enter or Space to show prompt.`
            : `Flashcard prompt: ${activeCard.front}. Press Enter or Space to reveal answer.`
        }
        onClick={() => setIsFlipped((prev) => !prev)}
        className={`w-full min-h-[210px] p-6 border rounded-sm text-left flex flex-col justify-between transition-colors duration-75 ${
          isFlipped
            ? 'border-[#0F766E] bg-[#0F766E]/[0.04]'
            : 'border-[#E2E4E8] bg-[#F4F5F6]/40 hover:bg-[#F4F5F6]/80'
        }`}
      >
        <div className="flex items-center justify-between gap-2 w-full">
          <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0F766E]">
            {isFlipped ? 'Answer' : 'Prompt'}
          </span>
          <span className="text-[11px] text-[#5A5F66] tabular-nums">
            Mastery {activeCard.difficultyScore}/100 · Click or Space to flip
          </span>
        </div>

        <p
          dir={contentDir}
          className="my-4 font-display text-base font-medium text-[#111214] leading-relaxed w-full"
        >
          {isFlipped ? activeCard.back : activeCard.front}
        </p>

        <span className="text-xs text-[#5A5F66]">
          {isFlipped
            ? 'Rate recall below to re-sort priority queue'
            : 'Recall the concept before revealing'}
        </span>
      </button>

      {/* Spaced-Repetition Self-Rating Controls (FR-09) */}
      <div className="mt-4 grid grid-cols-3 gap-2">
        {[
          { key: 'again', label: 'Again', hint: 'Urgent' },
          { key: 'hard', label: 'Hard', hint: 'Soon' },
          { key: 'easy', label: 'Easy', hint: 'Later' },
        ].map((option) => (
          <button
            key={option.key}
            type="button"
            onClick={() => handleRateCard(option.key)}
            className="py-2 px-3 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] text-[#111214] hover:border-[#0F766E] hover:text-[#0F766E] transition-colors duration-75 flex flex-col items-center"
          >
            <span className="text-xs font-medium">{option.label}</span>
            <span className="text-[10px] text-[#5A5F66]">{option.hint}</span>
          </button>
        ))}
      </div>

      {/* Inline Queue Feedback */}
      <div className="mt-3 min-h-[20px]" aria-live="polite">
        {statusFeedback && (
          <p className="text-xs text-[#0F766E] font-medium">{statusFeedback}</p>
        )}
      </div>

      {/* Compact Priority Queue Inspector */}
      {showQueue && (
        <div className="mt-3 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/50 divide-y divide-[#E2E4E8]">
          {deck.map((card, idx) => {
            const isCurrent = idx === currentCardIdx;
            return (
              <button
                key={card.id}
                type="button"
                onClick={() => handleCardStep(idx)}
                className={`w-full px-3 py-2 text-left text-xs flex items-center justify-between gap-3 transition-colors duration-75 ${
                  isCurrent ? 'bg-[#FFFFFF] font-semibold text-[#111214]' : 'text-[#5A5F66] hover:bg-[#FFFFFF]/70'
                }`}
              >
                <span className="truncate">
                  <span className="tabular-nums mr-2 text-[#0F766E]">
                    #{idx + 1}
                  </span>
                  <span dir={contentDir}>{card.front}</span>
                </span>
                <span className="tabular-nums shrink-0 text-[11px]">
                  {card.difficultyScore}/100
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Navigation Footer */}
      <div className="mt-4 pt-4 border-t border-[#E2E4E8] flex items-center justify-between gap-2">
        <button
          type="button"
          onClick={() =>
            handleCardStep((currentCardIdx - 1 + deck.length) % deck.length)
          }
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E4E8] rounded-sm text-[#111214] hover:bg-[#F4F5F6] transition-colors duration-75"
        >
          <ChevronLeft className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Previous</span>
        </button>

        <button
          type="button"
          onClick={() => handleCardStep((currentCardIdx + 1) % deck.length)}
          className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium border border-[#E2E4E8] rounded-sm text-[#111214] hover:bg-[#F4F5F6] transition-colors duration-75"
        >
          <span>Next</span>
          <ChevronRight className="w-3.5 h-3.5" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
