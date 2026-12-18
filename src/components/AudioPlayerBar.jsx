import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Pause, Play, Square, Volume2 } from 'lucide-react';
import { getLanguageConfig } from '../utils/languageConfig';

const SPEED_OPTIONS = [0.75, 1.0, 1.25, 1.5];

function selectVoiceForLanguage(voices, targetBcp47) {
  if (!Array.isArray(voices) || voices.length === 0) return null;

  const targetLower = String(targetBcp47 || 'en-US').toLowerCase();
  const baseCode = targetLower.split('-')[0];

  const exactMatches = voices.filter(
    (v) => v.lang && v.lang.toLowerCase() === targetLower
  );
  if (exactMatches.length > 0) {
    return (
      exactMatches.find((v) => v.default) ||
      exactMatches.find((v) => v.localService) ||
      exactMatches[0]
    );
  }

  const baseMatches = voices.filter((v) => {
    if (!v.lang) return false;
    const langLower = v.lang.toLowerCase();
    return langLower === baseCode || langLower.startsWith(`${baseCode}-`);
  });
  if (baseMatches.length > 0) {
    return baseMatches.find((v) => v.default) || baseMatches[0];
  }

  return null;
}

function resolveWordRange(sentenceText, charIndex, charLength) {
  if (typeof charIndex !== 'number' || charIndex < 0 || charIndex >= sentenceText.length) {
    return null;
  }

  if (typeof charLength === 'number' && charLength > 0) {
    return { start: charIndex, end: Math.min(sentenceText.length, charIndex + charLength) };
  }

  // Fallback length scan when a browser omits SpeechSynthesisEvent.charLength
  const slice = sentenceText.slice(charIndex);
  const match = slice.match(/^[\p{L}\p{N}]+/u);
  if (!match) return null;
  return { start: charIndex, end: charIndex + match[0].length };
}

export default function AudioPlayerBar({
  sentences,
  languageCode = 'en',
  resetKey,
  onHighlightChange,
}) {
  const langConfig = getLanguageConfig(languageCode);
  const isSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.SpeechSynthesisUtterance !== 'undefined';

  const [status, setStatus] = useState('idle'); // 'idle' | 'playing' | 'paused'
  const [speed, setSpeed] = useState(1.0);
  const [activeSentenceIdx, setActiveSentenceIdx] = useState(null);
  const [voices, setVoices] = useState([]);
  const [voicesLoaded, setVoicesLoaded] = useState(false);

  const playbackGenRef = useRef(0);
  const activeSentenceRef = useRef(0);
  const sentencesRef = useRef(sentences);
  const speedRef = useRef(speed);
  const voicesRef = useRef(voices);

  sentencesRef.current = sentences;
  speedRef.current = speed;
  voicesRef.current = voices;

  // Load available OS speech voices safely including async voiceschanged
  useEffect(() => {
    if (!isSupported) return undefined;

    function syncVoices() {
      try {
        const list = window.speechSynthesis.getVoices() || [];
        setVoices(list);
        if (list.length > 0) {
          setVoicesLoaded(true);
        }
      } catch {
        setVoices([]);
      }
    }

    syncVoices();
    window.speechSynthesis.addEventListener?.('voiceschanged', syncVoices);
    return () => {
      window.speechSynthesis.removeEventListener?.('voiceschanged', syncVoices);
    };
  }, [isSupported]);

  const stopPlayback = useCallback(() => {
    playbackGenRef.current += 1;
    if (isSupported) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancellation errors on unsupported environments
      }
    }
    activeSentenceRef.current = 0;
    setStatus('idle');
    setActiveSentenceIdx(null);
    onHighlightChange({ sentenceIndex: null, wordRange: null });
  }, [isSupported, onHighlightChange]);

  // Cancel speech cleanly when switching reader views or loading new material
  useEffect(() => {
    stopPlayback();
  }, [resetKey, stopPlayback]);

  // Ensure speech stops cleanly on unmount
  useEffect(() => {
    return () => {
      playbackGenRef.current += 1;
      if (isSupported) {
        try {
          window.speechSynthesis.cancel();
        } catch {
          // Ignore cleanup errors
        }
      }
    };
  }, [isSupported]);

  const speakSentenceAt = useCallback(
    (index, rateOverride) => {
      if (!isSupported) return;
      const queue = sentencesRef.current;

      if (!queue || index >= queue.length) {
        stopPlayback();
        return;
      }

      const sentence = queue[index];
      const currentGen = playbackGenRef.current;
      const chosenRate = rateOverride ?? speedRef.current;

      activeSentenceRef.current = index;
      setActiveSentenceIdx(index);
      setStatus('playing');
      onHighlightChange({ sentenceIndex: index, wordRange: null });

      const utterance = new window.SpeechSynthesisUtterance(sentence.text);
      utterance.lang = langConfig.bcp47;
      utterance.rate = chosenRate;

      const selectedVoice = selectVoiceForLanguage(voicesRef.current, langConfig.bcp47);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onboundary = (event) => {
        if (playbackGenRef.current !== currentGen) return;
        if (event.name === 'word' || (!event.name && typeof event.charIndex === 'number')) {
          const range = resolveWordRange(
            sentence.text,
            event.charIndex,
            event.charLength
          );
          if (range) {
            onHighlightChange({ sentenceIndex: index, wordRange: range });
          }
        }
      };

      utterance.onend = () => {
        if (playbackGenRef.current !== currentGen) return;
        const nextIndex = index + 1;
        if (nextIndex < sentencesRef.current.length) {
          speakSentenceAt(nextIndex);
        } else {
          stopPlayback();
        }
      };

      utterance.onerror = () => {
        if (playbackGenRef.current !== currentGen) return;
        stopPlayback();
      };

      try {
        window.speechSynthesis.speak(utterance);
      } catch {
        stopPlayback();
      }
    },
    [isSupported, langConfig.bcp47, onHighlightChange, stopPlayback]
  );

  function handlePlay() {
    if (!isSupported || sentences.length === 0) return;

    if (status === 'paused') {
      try {
        window.speechSynthesis.resume();
        setStatus('playing');
      } catch {
        playbackGenRef.current += 1;
        window.speechSynthesis.cancel();
        speakSentenceAt(activeSentenceRef.current);
      }
      return;
    }

    playbackGenRef.current += 1;
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore prior cancel errors
    }
    speakSentenceAt(0);
  }

  function handlePause() {
    if (!isSupported || status !== 'playing') return;
    try {
      window.speechSynthesis.pause();
      setStatus('paused');
    } catch {
      stopPlayback();
    }
  }

  function handleSpeedChange(nextSpeed) {
    setSpeed(nextSpeed);
    speedRef.current = nextSpeed;

    if (status === 'playing' || status === 'paused') {
      const resumeIndex = activeSentenceRef.current;
      playbackGenRef.current += 1;
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore cancel errors
      }
      speakSentenceAt(resumeIndex, nextSpeed);
    }
  }

  if (!isSupported) {
    return (
      <div
        role="status"
        className="px-4 sm:px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E2E4E8] flex items-center gap-2 text-xs text-[#5A5F66]"
      >
        <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
        <span>Audio playback is not supported in this browser.</span>
      </div>
    );
  }

  const matchedVoice = useMemo(
    () => selectVoiceForLanguage(voices, langConfig.bcp47),
    [voices, langConfig.bcp47]
  );
  const showMissingVoiceNotice = voicesLoaded && voices.length > 0 && !matchedVoice;

  const totalSentences = sentences.length;
  const displayIndex = activeSentenceIdx !== null ? activeSentenceIdx + 1 : 0;

  return (
    <div
      aria-label="Synchronized audio player"
      className="px-4 sm:px-6 py-2.5 bg-[#FFFFFF] border-b border-[#E2E4E8] text-[#111214] space-y-1.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5">
        {/* Left: Transport Controls */}
        <div className="flex items-center gap-2">
          {status === 'playing' ? (
            <button
              type="button"
              onClick={handlePause}
              aria-label="Pause audio playback"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] border border-[#0F766E] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
            >
              <Pause className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Pause</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={handlePlay}
              disabled={totalSentences === 0}
              aria-label={status === 'paused' ? 'Resume audio playback' : 'Play audio read-aloud'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] border border-[#0F766E] rounded-sm hover:bg-[#0D655E] disabled:opacity-40 transition-colors duration-75"
            >
              <Play className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{status === 'paused' ? 'Resume' : 'Listen'}</span>
            </button>
          )}

          {status !== 'idle' && (
            <button
              type="button"
              onClick={stopPlayback}
              aria-label="Stop audio playback"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#111214] bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm hover:bg-[#F4F5F6] transition-colors duration-75"
            >
              <Square className="w-3 h-3" aria-hidden="true" />
              <span>Stop</span>
            </button>
          )}

          <span
            aria-live="polite"
            className="text-xs text-[#5A5F66] tabular-nums ml-1"
          >
            {status !== 'idle' && displayIndex > 0
              ? `Sentence ${displayIndex} of ${totalSentences}`
              : `${langConfig.bcp47} · ${totalSentences} ${totalSentences === 1 ? 'sentence' : 'sentences'}`}
          </span>
        </div>

        {/* Right: Playback Speed Selector */}
        <div
          role="group"
          aria-label="Playback speed"
          className="inline-flex items-center border border-[#E2E4E8] rounded-sm overflow-hidden"
        >
          {SPEED_OPTIONS.map((rate, idx) => {
            const isSelected = speed === rate;
            return (
              <button
                key={rate}
                type="button"
                aria-pressed={isSelected}
                onClick={() => handleSpeedChange(rate)}
                className={`px-2 py-1 text-[11px] font-medium tabular-nums transition-colors duration-75 ${
                  idx > 0 ? 'border-l border-[#E2E4E8]' : ''
                } ${
                  isSelected
                    ? 'bg-[#0F766E] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#5A5F66] hover:text-[#111214]'
                }`}
              >
                {rate === 1 ? '1.0x' : rate === 1.5 ? '1.5x' : `${rate}x`}
              </button>
            );
          })}
        </div>
      </div>

      {showMissingVoiceNotice && (
        <p role="status" className="text-[11px] text-[#5A5F66]">
          No {langConfig.label} ({langConfig.bcp47}) speech voice is installed on this device — browser default voice will be used.
        </p>
      )}
    </div>
  );
}
