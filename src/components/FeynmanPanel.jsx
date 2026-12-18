import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Loader2,
  Mic,
  MicOff,
  RotateCcw,
} from 'lucide-react';
import { evaluateFeynmanExplanation } from '../services/geminiService';
import { getLanguageConfig } from '../utils/languageConfig';

const MIN_FEYNMAN_WORDS = 12;

function countWords(text) {
  const trimmed = String(text || '').trim();
  return trimmed ? trimmed.split(/\s+/).length : 0;
}

function getSpeechRecognitionConstructor() {
  if (typeof window === 'undefined') return null;
  return window.SpeechRecognition || window.webkitSpeechRecognition || null;
}

function mapSpeechError(errorCode) {
  if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
    return 'Microphone permission was denied. Enable microphone access in your browser or type your explanation below.';
  }
  if (errorCode === 'audio-capture') {
    return 'No microphone device was detected. You can type or paste your explanation below.';
  }
  if (errorCode === 'no-speech') {
    return 'No speech was detected. Try speaking again or type your explanation below.';
  }
  return 'Voice recognition stopped — you can continue typing or editing below.';
}

export default function FeynmanPanel({
  title,
  summaryPoints = [],
  glossary = [],
  languageCode = 'en',
  isActiveTab = true,
  onFeynmanEvaluated,
}) {
  const langConfig = getLanguageConfig(languageCode);
  const SpeechRecognitionCtor = getSpeechRecognitionConstructor();
  const isSpeechSupported = Boolean(SpeechRecognitionCtor);

  const [explanationText, setExplanationText] = useState('');
  const [isRecording, setIsRecording] = useState(false);
  const [voiceNotice, setVoiceNotice] = useState('');
  const [validationError, setValidationError] = useState('');
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [evaluation, setEvaluation] = useState(null);

  const recognitionRef = useRef(null);
  const committedBaseRef = useRef('');
  const textareaRef = useRef(null);

  const wordCount = countWords(explanationText);

  const stopRecording = useCallback(() => {
    const activeRec = recognitionRef.current;
    recognitionRef.current = null;
    if (activeRec) {
      try {
        activeRec.onresult = null;
        activeRec.onerror = null;
        activeRec.onend = null;
        activeRec.stop();
      } catch {
        // Ignore stop errors if recognition already terminated
      }
    }
    setIsRecording(false);
  }, []);

  // Reset panel state when material changes
  useEffect(() => {
    stopRecording();
    setExplanationText('');
    setVoiceNotice('');
    setValidationError('');
    setEvaluation(null);
  }, [title, summaryPoints, stopRecording]);

  // Stop recording cleanly if user switches tabs or unmounts
  useEffect(() => {
    if (!isActiveTab && isRecording) {
      stopRecording();
    }
  }, [isActiveTab, isRecording, stopRecording]);

  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  function handleStartRecording() {
    if (!SpeechRecognitionCtor || isEvaluating) return;

    setVoiceNotice('');
    setValidationError('');
    committedBaseRef.current = explanationText.trim();

    try {
      const recognition = new SpeechRecognitionCtor();
      recognition.lang = langConfig.bcp47;
      recognition.continuous = true;
      recognition.interimResults = true;

      recognition.onresult = (event) => {
        let finalPart = '';
        let interimPart = '';

        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result[0]?.transcript || '';
          if (result.isFinal) {
            finalPart += `${transcript} `;
          } else {
            interimPart += `${transcript} `;
          }
        }

        const merged = [
          committedBaseRef.current,
          finalPart.trim(),
          interimPart.trim(),
        ]
          .filter(Boolean)
          .join(' ');

        setExplanationText(merged);
      };

      recognition.onerror = (event) => {
        setVoiceNotice(mapSpeechError(event?.error));
        stopRecording();
      };

      recognition.onend = () => {
        recognitionRef.current = null;
        setIsRecording(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
      setIsRecording(true);
    } catch {
      setVoiceNotice(
        'Unable to start voice recognition. You can type or paste your explanation below.'
      );
      stopRecording();
    }
  }

  async function handleEvaluate(event) {
    event.preventDefault();
    if (isEvaluating) return;

    if (isRecording) {
      stopRecording();
    }

    if (wordCount < MIN_FEYNMAN_WORDS) {
      setValidationError(
        `Please share at least ${MIN_FEYNMAN_WORDS} words (currently ${wordCount}) in your own words before checking recall.`
      );
      return;
    }

    setValidationError('');
    setIsEvaluating(true);

    try {
      const response = await evaluateFeynmanExplanation({
        title,
        summaryPoints,
        glossary,
        learnerExplanation: explanationText,
        language: langConfig.code,
      });

      setEvaluation(response);
      onFeynmanEvaluated?.(response.result.scorePct);
    } finally {
      setIsEvaluating(false);
    }
  }

  function handleTryAgain() {
    setEvaluation(null);
    setValidationError('');
    window.setTimeout(() => {
      textareaRef.current?.focus();
    }, 0);
  }

  return (
    <div
      id="study-panel-feynman"
      role="tabpanel"
      aria-labelledby="study-tab-feynman"
      className="p-6"
    >
      {/* Panel Header */}
      <div className="flex items-center justify-between gap-2 pb-4 mb-4 border-b border-[#E2E4E8]">
        <div>
          <h2 className="font-display text-sm font-semibold text-[#111214]">
            Feynman Voice Check
          </h2>
          <p className="text-xs text-[#5A5F66] mt-0.5">
            Teach the core concept simply in your own words to expose gaps.
          </p>
        </div>
        <span className="text-xs text-[#5A5F66] tabular-nums shrink-0">
          {wordCount} {wordCount === 1 ? 'word' : 'words'}
        </span>
      </div>

      {/* Unsupported Browser or Mic Notice */}
      {(!isSpeechSupported || voiceNotice) && (
        <div
          role="status"
          aria-live="polite"
          className="mb-4 p-3 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/60 text-xs text-[#5A5F66] flex items-start gap-2"
        >
          <AlertCircle className="w-3.5 h-3.5 text-[#5A5F66] shrink-0 mt-0.5" aria-hidden="true" />
          <span>
            {voiceNotice ||
              'Voice transcription is not supported in this browser — type or edit your explanation below.'}
          </span>
        </div>
      )}

      {/* Voice Transport & Editable Transcript Form */}
      <form onSubmit={handleEvaluate} noValidate>
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
          {isSpeechSupported && (
            <div className="flex items-center gap-2">
              {isRecording ? (
                <button
                  type="button"
                  onClick={stopRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#111214] text-[#FFFFFF] border border-[#111214] rounded-sm hover:bg-[#272A2E] transition-colors duration-75"
                >
                  <MicOff className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Stop Recording</span>
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isEvaluating}
                  onClick={handleStartRecording}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#FFFFFF] text-[#111214] border border-[#E2E4E8] rounded-sm hover:bg-[#F4F5F6] disabled:opacity-50 transition-colors duration-75"
                >
                  <Mic className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
                  <span>Start Voice Check</span>
                </button>
              )}

              {isRecording && (
                <span
                  role="status"
                  aria-live="polite"
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]"
                >
                  <span
                    aria-hidden="true"
                    className="w-2 h-2 rounded-full bg-[#0F766E]"
                  />
                  <span>Listening ({langConfig.bcp47})</span>
                </span>
              )}
            </div>
          )}

          {explanationText.length > 0 && !isRecording && (
            <button
              type="button"
              disabled={isEvaluating}
              onClick={() => {
                setExplanationText('');
                setValidationError('');
                setEvaluation(null);
              }}
              className="text-xs font-medium text-[#5A5F66] hover:text-[#111214] transition-colors duration-75 ml-auto"
            >
              Clear
            </button>
          )}
        </div>

        <label htmlFor="feynman-explanation-input" className="sr-only">
          Your plain-language explanation
        </label>
        <textarea
          ref={textareaRef}
          id="feynman-explanation-input"
          dir={langConfig.dir}
          rows={5}
          value={explanationText}
          disabled={isEvaluating}
          onChange={(e) => {
            setValidationError('');
            setExplanationText(e.target.value);
          }}
          placeholder="Explain the topic as if teaching a friend who has never studied it before (speak or type at least 12 words)..."
          aria-describedby={validationError ? 'feynman-validation-error' : undefined}
          className="w-full p-3.5 text-sm leading-relaxed text-[#111214] bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm placeholder:text-[#5A5F66]/70 resize-y focus:outline-none focus:border-[#0F766E]"
        />

        {validationError && (
          <p
            id="feynman-validation-error"
            role="alert"
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-medium text-[#B91C1C]"
          >
            <AlertCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{validationError}</span>
          </p>
        )}

        <div className="mt-3 flex items-center justify-between gap-3">
          <span className="text-[11px] text-[#5A5F66] tabular-nums">
            Minimum {MIN_FEYNMAN_WORDS} words
          </span>

          <button
            type="submit"
            disabled={isEvaluating}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] rounded-sm hover:bg-[#0D655E] disabled:opacity-60 transition-colors duration-75"
          >
            {isEvaluating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" aria-hidden="true" />
                <span>Evaluating…</span>
              </>
            ) : (
              <>
                <span>Check Explanation</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </>
            )}
          </button>
        </div>
      </form>

      {/* Evaluation Feedback Card */}
      {evaluation && (
        <div
          role="region"
          aria-label="Feynman evaluation feedback"
          className="editorial-enter mt-6 pt-5 border-t border-[#E2E4E8] space-y-4"
        >
          <div className="p-4 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/50 flex items-center justify-between gap-3">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5F66]">
                Recall Mastery
              </p>
              <p className="font-display text-2xl font-semibold text-[#111214] tabular-nums mt-0.5">
                {evaluation.result.scorePct}%
              </p>
            </div>

            <div className="flex items-center gap-2">
              <span className="text-[11px] font-medium px-2 py-0.5 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] text-[#111214]">
                {evaluation.mode === 'live' ? 'AI Evaluation' : 'Local Evaluation'}
              </span>
              <button
                type="button"
                onClick={handleTryAgain}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6] transition-colors duration-75"
              >
                <RotateCcw className="w-3 h-3" aria-hidden="true" />
                <span>Try Again</span>
              </button>
            </div>
          </div>

          <p
            dir={langConfig.dir}
            className="text-xs sm:text-sm leading-relaxed text-[#111214]"
          >
            {evaluation.result.feedback}
          </p>

          {evaluation.notice && (
            <p className="text-[11px] text-[#5A5F66]">{evaluation.notice}</p>
          )}

          {/* Concepts Covered */}
          {evaluation.result.coveredConcepts.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#0F766E] mb-2">
                Concepts Covered ({evaluation.result.coveredConcepts.length})
              </h3>
              <ul className="space-y-1.5">
                {evaluation.result.coveredConcepts.map((concept, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[#111214] leading-snug"
                  >
                    <CheckCircle2
                      className="w-3.5 h-3.5 text-[#0F766E] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium">Covered:</strong>{' '}
                      <span dir={langConfig.dir}>{concept}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Concepts to Review */}
          {evaluation.result.missedConcepts.length > 0 && (
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.06em] text-[#5A5F66] mb-2">
                Concepts to Review ({evaluation.result.missedConcepts.length})
              </h3>
              <ul className="space-y-1.5">
                {evaluation.result.missedConcepts.map((concept, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-[#5A5F66] leading-snug"
                  >
                    <AlertCircle
                      className="w-3.5 h-3.5 text-[#5A5F66] shrink-0 mt-0.5"
                      aria-hidden="true"
                    />
                    <span>
                      <strong className="font-medium text-[#111214]">Clarify:</strong>{' '}
                      <span dir={langConfig.dir}>{concept}</span>
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
