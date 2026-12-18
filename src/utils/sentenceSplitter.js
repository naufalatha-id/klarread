/**
 * Deterministically splits a single paragraph into trimmed, non-empty sentence strings
 * for synchronized Text-to-Speech highlighting.
 *
 * @param {string} paragraph
 * @returns {string[]}
 */
export function splitParagraphIntoSentences(paragraph) {
  const trimmed = String(paragraph || '').trim();
  if (!trimmed) return [];

  const matches = trimmed.match(/[^.!?。！？؟]+(?:[.!?。！？؟]+|$)/g);
  if (!matches) return [trimmed];

  return matches
    .map((segment) => segment.trim())
    .filter((segment) => segment.length > 0);
}

/**
 * Builds an indexed list of sentences across an array of paragraphs, returning both
 * per-paragraph structured entries (for rendering) and a flat playback queue.
 *
 * @param {string[]} paragraphs
 * @returns {{ paragraphSentences: Array<Array<{ index: number, text: string }>>, flatSentences: Array<{ index: number, paragraphIndex: number, text: string }> }}
 */
export function buildSentenceIndex(paragraphs = []) {
  const paragraphSentences = [];
  const flatSentences = [];
  let runningIndex = 0;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    const sentences = splitParagraphIntoSentences(paragraph);
    const indexed = sentences.map((text) => {
      const entry = { index: runningIndex, paragraphIndex, text };
      flatSentences.push(entry);
      runningIndex += 1;
      return entry;
    });
    paragraphSentences.push(indexed);
  });

  return { paragraphSentences, flatSentences };
}
