import { Fragment, createElement } from 'react';

// Single-pass O(n) pattern splitting alphanumeric word segments, whitespace, and punctuation.
// Splitting punctuation separately ensures hyphenated words (e.g., "self-balancing")
// receive fixation prefixes on each sub-segment while leaving punctuation untouched.
const TOKEN_PATTERN = /([\p{L}\p{N}]+|\s+|[^\p{L}\p{N}\s]+)/gu;
const WORD_SEGMENT_CHECK = /^[\p{L}\p{N}]+$/u;

/**
 * Tokenizes plain text in O(n) time into React-safe Bionic Reading descriptors.
 * Computes the fixation prefix length via Math.ceil(word.length * 0.45) and tracks
 * character offsets for synchronized Text-to-Speech word highlighting.
 *
 * @param {string} text
 * @returns {Array<{ type: 'word' | 'other', prefix: string, rest: string, raw: string, start: number, end: number }>}
 */
export function tokenizeBionicText(text) {
  if (!text) return [];

  const tokens = [];
  const matches = text.matchAll(TOKEN_PATTERN);

  for (const match of matches) {
    const raw = match[0];
    const start = match.index ?? 0;
    const end = start + raw.length;

    if (WORD_SEGMENT_CHECK.test(raw)) {
      const prefixLen = Math.ceil(raw.length * 0.45);
      tokens.push({
        type: 'word',
        prefix: raw.slice(0, prefixLen),
        rest: raw.slice(prefixLen),
        raw,
        start,
        end,
      });
    } else {
      tokens.push({
        type: 'other',
        prefix: '',
        rest: raw,
        raw,
        start,
        end,
      });
    }
  }

  return tokens;
}

/**
 * Renders text with optional Bionic Reading fixation prefixes and optional TTS word highlight
 * using React elements (never dangerouslySetInnerHTML) so it composes safely with
 * inline Smart Glossary highlights and synchronized audio playback.
 */
export function BionicText({ text, enabled = false, highlightRange = null }) {
  if (!enabled && !highlightRange) {
    return createElement(Fragment, null, text);
  }

  const tokens = tokenizeBionicText(text);

  return createElement(
    Fragment,
    null,
    tokens.map((token, index) => {
      if (token.type !== 'word') {
        return createElement(Fragment, { key: index }, token.raw);
      }

      const isWordHighlighted =
        highlightRange !== null &&
        token.start < highlightRange.end &&
        token.end > highlightRange.start;

      const content = enabled
        ? [
            createElement('strong', { key: 'p', className: 'font-bold' }, token.prefix),
            token.rest,
          ]
        : token.raw;

      if (isWordHighlighted) {
        return createElement(
          'mark',
          {
            key: index,
            style: {
              backgroundColor: 'var(--reader-tts-word-bg)',
              color: 'inherit',
            },
            className: 'rounded-xs px-0.5',
          },
          content
        );
      }

      return createElement(Fragment, { key: index }, content);
    })
  );
}
