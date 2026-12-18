import { Fragment, useCallback, useEffect, useMemo, useState } from 'react';
import { ArrowLeft, BookOpen, Info, Volume2, X } from 'lucide-react';
import AccessibilityBar from './AccessibilityBar';
import AudioPlayerBar from './AudioPlayerBar';
import FeynmanPanel from './FeynmanPanel';
import FlashcardPanel from './FlashcardPanel';
import GlossaryPopover from './GlossaryPopover';
import QuizPanel from './QuizPanel';
import ReadingRuler from './ReadingRuler';
import { BionicText } from '../utils/bionicText';
import { getLanguageConfig } from '../utils/languageConfig';
import { buildSentenceIndex } from '../utils/sentenceSplitter';

const READER_MODES = [
  { id: 'eli5', label: 'Plain Language (ELI5)' },
  { id: 'summary', label: 'Key Point Summary' },
  { id: 'source', label: 'Source Text' },
];

const STUDY_TABS = [
  { id: 'quiz', label: 'Quiz' },
  { id: 'flashcards', label: 'Flashcards' },
  { id: 'feynman', label: 'Feynman' },
];

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function splitSentenceWithGlossary(text, glossary) {
  if (!text || !glossary || glossary.length === 0) {
    return [{ text, glossaryItem: null, start: 0, end: text.length }];
  }

  const termMap = new Map();
  const escapedTerms = [];

  for (const item of glossary) {
    const normalized = item.term.trim();
    if (!normalized) continue;
    termMap.set(normalized.toLowerCase(), item);
    escapedTerms.push(escapeRegExp(normalized));
  }

  if (escapedTerms.length === 0) {
    return [{ text, glossaryItem: null, start: 0, end: text.length }];
  }

  escapedTerms.sort((a, b) => b.length - a.length);
  const patternParts = escapedTerms.map((termPattern) =>
    /[\u4E00-\u9FFF]/.test(termPattern)
      ? termPattern
      : `(?<!\\p{L})${termPattern}(?!\\p{L})`
  );
  const matcher = new RegExp(`(${patternParts.join('|')})`, 'giu');

  const segments = [];
  let lastIndex = 0;

  for (const match of text.matchAll(matcher)) {
    const start = match.index ?? 0;
    const matchedText = match[0];

    if (start > lastIndex) {
      segments.push({
        text: text.slice(lastIndex, start),
        glossaryItem: null,
        start: lastIndex,
        end: start,
      });
    }

    segments.push({
      text: matchedText,
      glossaryItem: termMap.get(matchedText.toLowerCase()) ?? null,
      start,
      end: start + matchedText.length,
    });

    lastIndex = start + matchedText.length;
  }

  if (lastIndex < text.length) {
    segments.push({
      text: text.slice(lastIndex),
      glossaryItem: null,
      start: lastIndex,
      end: text.length,
    });
  }

  return segments.length > 0
    ? segments
    : [{ text, glossaryItem: null, start: 0, end: text.length }];
}

function AnnotatedSentence({
  sentence,
  glossary,
  bionicEnabled,
  isActiveSentence,
  activeWordRange,
  inlineTerm,
  onSelectInlineTerm,
}) {
  const segments = useMemo(
    () => splitSentenceWithGlossary(sentence.text, glossary),
    [sentence.text, glossary]
  );

  const sentenceContent = segments.map((segment, idx) => {
    let relativeWordRange = null;
    if (
      isActiveSentence &&
      activeWordRange &&
      activeWordRange.start < segment.end &&
      activeWordRange.end > segment.start
    ) {
      relativeWordRange = {
        start: Math.max(0, activeWordRange.start - segment.start),
        end: Math.min(segment.text.length, activeWordRange.end - segment.start),
      };
    }

    if (!segment.glossaryItem) {
      return (
        <Fragment key={idx}>
          <BionicText
            text={segment.text}
            enabled={bionicEnabled}
            highlightRange={relativeWordRange}
          />
        </Fragment>
      );
    }

    const isGlossaryActive = inlineTerm === segment.glossaryItem.term;
    return (
      <button
        key={idx}
        type="button"
        data-glossary-trigger="true"
        aria-expanded={isGlossaryActive}
        onClick={() => onSelectInlineTerm(segment.glossaryItem.term)}
        style={{
          textDecorationColor: 'var(--reader-accent)',
          color: 'var(--reader-ink)',
        }}
        className="inline underline decoration-2 underline-offset-4 font-medium rounded-xs hover:opacity-80 transition-opacity duration-75 cursor-pointer text-left"
      >
        <BionicText
          text={segment.text}
          enabled={bionicEnabled}
          highlightRange={relativeWordRange}
        />
      </button>
    );
  });

  if (!isActiveSentence) {
    return <>{sentenceContent}</>;
  }

  return (
    <span
      style={{
        backgroundColor: 'var(--reader-tts-bg)',
        borderBottom: '1px solid var(--reader-tts-border)',
      }}
      className="rounded-xs px-0.5 py-[1px]"
    >
      {sentenceContent}
    </span>
  );
}

export default function DualPaneWorkspace({
  studyPack,
  rawText,
  prefs,
  onUpdatePref,
  onResetPrefs,
  sessionMode = 'demo',
  generationNotice = null,
  onDismissNotice,
  isFocusDimmed = false,
  onBackToInput,
  onQuizComplete,
  onCardReviewed,
  onFeynmanEvaluated,
}) {

  const langConfig = getLanguageConfig(studyPack.language);
  const effectiveBionicEnabled = prefs.bionicReading && langConfig.supportsBionic;

  const [readerMode, setReaderMode] = useState('eli5');
  const [studyTab, setStudyTab] = useState('quiz');
  const [activeGlossaryTerm, setActiveGlossaryTerm] = useState(
    studyPack.glossary[0]?.term ?? null
  );
  const [inlinePopoverTerm, setInlinePopoverTerm] = useState(null);
  const [ttsHighlight, setTtsHighlight] = useState({
    sentenceIndex: null,
    wordRange: null,
  });

  useEffect(() => {
    setActiveGlossaryTerm(studyPack.glossary[0]?.term ?? null);
    setInlinePopoverTerm(null);
  }, [studyPack]);

  const activeParagraphs = useMemo(() => {
    if (readerMode === 'eli5') {
      return studyPack.eli5Text.split('\n\n').filter((p) => p.trim().length > 0);
    }
    if (readerMode === 'summary') {
      return studyPack.summaryPoints;
    }
    return rawText
      .trim()
      .split(/\n\s*\n/)
      .filter((p) => p.trim().length > 0);
  }, [readerMode, studyPack, rawText]);

  const { paragraphSentences, flatSentences } = useMemo(
    () => buildSentenceIndex(activeParagraphs),
    [activeParagraphs]
  );

  const handleHighlightChange = useCallback((nextHighlight) => {
    setTtsHighlight(nextHighlight);
  }, []);

  const selectedGlossaryItem = studyPack.glossary.find(
    (item) => item.term === activeGlossaryTerm
  );
  const inlinePopoverItem = studyPack.glossary.find(
    (item) => item.term === inlinePopoverTerm
  );

  const readingFontClass =
    prefs.fontFamily === 'dyslexic'
      ? 'font-reading-dyslexic'
      : 'font-reading-sans';

  const readingTypographyStyle = {
    fontSize: `${prefs.fontSize}px`,
    lineHeight: prefs.lineHeight,
    letterSpacing: `${prefs.letterSpacing}em`,
    color: 'var(--reader-ink)',
  };

  function handleInlineGlossaryToggle(term) {
    setActiveGlossaryTerm(term);
    setInlinePopoverTerm((prev) => (prev === term ? null : term));
  }

  function renderSentencesInParagraph(sentencesInParagraph) {
    return sentencesInParagraph.map((sentence, idx) => {
      const isActive = ttsHighlight.sentenceIndex === sentence.index;
      return (
        <Fragment key={sentence.index}>
          {idx > 0 ? ' ' : null}
          <AnnotatedSentence
            sentence={sentence}
            glossary={studyPack.glossary}
            bionicEnabled={effectiveBionicEnabled}
            isActiveSentence={isActive}
            activeWordRange={isActive ? ttsHighlight.wordRange : null}
            inlineTerm={inlinePopoverTerm}
            onSelectInlineTerm={handleInlineGlossaryToggle}
          />
        </Fragment>
      );
    });
  }

  const dimChromeClass = isFocusDimmed
    ? 'opacity-55 hover:opacity-100 focus-within:opacity-100 transition-opacity duration-150'
    : 'transition-opacity duration-150';

  const disciplineLabel = studyPack.category || studyPack.discipline || 'General';

  return (
    <section
      id="panel-workspace"
      role="tabpanel"
      aria-labelledby="nav-tab-workspace"
      className="editorial-enter max-w-[1360px] mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8"
    >
      {/* Calm Inline Runtime Notice Banner */}
      {generationNotice && (
        <div
          role="status"
          aria-live="polite"
          className={`mb-4 px-4 py-2.5 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm flex items-center justify-between gap-3 text-xs text-[#111214] ${dimChromeClass}`}
        >
          <div className="flex items-center gap-2 min-w-0">
            <Info
              className="w-3.5 h-3.5 text-[#0F766E] shrink-0"
              aria-hidden="true"
            />
            <span className="truncate sm:whitespace-normal">{generationNotice}</span>
          </div>

          {onDismissNotice && (
            <button
              type="button"
              onClick={onDismissNotice}
              aria-label="Dismiss notice"
              className="p-0.5 text-[#5A5F66] hover:text-[#111214] rounded-sm shrink-0"
            >
              <X className="w-3.5 h-3.5" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {/* Workspace Sub-Header */}
      <div
        className={`bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm px-4 sm:px-5 py-3 mb-6 flex flex-wrap items-center justify-between gap-3 ${dimChromeClass}`}
      >
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBackToInput}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium text-[#111214] border border-[#E2E4E8] rounded-sm hover:bg-[#F4F5F6] transition-colors duration-75 shrink-0"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>New Material</span>
          </button>

          <span aria-hidden="true" className="h-4 w-px bg-[#E2E4E8] shrink-0" />

          <div className="min-w-0 flex items-center gap-2.5">
            <span className="hidden sm:inline-block text-[11px] font-medium px-2 py-0.5 border border-[#E2E4E8] bg-[#F4F5F6]/70 text-[#5A5F66] rounded-sm shrink-0">
              {disciplineLabel}
            </span>
            <h1
              dir={langConfig.dir}
              className="font-display text-sm sm:text-base font-semibold text-[#111214] truncate"
            >
              {studyPack.title}
            </h1>
          </div>
        </div>

        {/* Audio, Mode & Reading Time Indicators */}
        <div className="flex items-center gap-2 text-xs text-[#5A5F66]">
          <span className="hidden sm:inline-block px-2 py-1 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] text-[#111214]">
            {sessionMode === 'live' ? 'Gemini' : 'Demo Pack'}
          </span>
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 border border-[#E2E4E8] rounded-sm bg-[#F4F5F6]/40">
            <Volume2 className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
            <span>TTS · {langConfig.bcp47}</span>
          </span>
          <span className="hidden md:inline-block tabular-nums px-2.5 py-1 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF]">
            {studyPack.readingTime} read
          </span>
        </div>
      </div>

      {/* Dual-Pane Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LEFT PANE: Adaptive Reading Canvas (stays 100% legible during Dim Distractions) */}
        <article
          aria-label="Adaptive Reading Canvas"
          className="lg:col-span-7 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm overflow-hidden relative z-10"
        >
          {/* Docked Instant Accessibility Toolbar */}
          <AccessibilityBar
            prefs={prefs}
            bionicSupported={langConfig.supportsBionic}
            onUpdatePref={onUpdatePref}
            onReset={onResetPrefs}
          />

          {/* Synchronized Text-to-Speech Player Bar (FR-07) */}
          <AudioPlayerBar
            sentences={flatSentences}
            languageCode={langConfig.code}
            resetKey={`${studyPack.title}:${readerMode}:${langConfig.code}`}
            onHighlightChange={handleHighlightChange}
          />

          {/* Scoped Reading Theme Surface */}
          <div
            data-reading-theme={prefs.theme}
            style={{
              backgroundColor: 'var(--reader-bg)',
              color: 'var(--reader-ink)',
            }}
            className="transition-colors duration-75"
          >
            {/* Reader Mode Bar */}
            <div
              style={{ borderColor: 'var(--reader-border)' }}
              className="px-4 sm:px-6 border-b flex flex-wrap items-center justify-between gap-2"
            >
              <div
                role="tablist"
                aria-label="Reading view mode"
                className="flex items-center gap-1 overflow-x-auto"
              >
                {READER_MODES.map((mode) => {
                  const isActive = readerMode === mode.id;
                  return (
                    <button
                      key={mode.id}
                      role="tab"
                      type="button"
                      aria-selected={isActive}
                      onClick={() => {
                        setInlinePopoverTerm(null);
                        setReaderMode(mode.id);
                      }}
                      style={{
                        color: isActive
                          ? 'var(--reader-ink)'
                          : 'var(--reader-muted)',
                      }}
                      className="relative py-3.5 px-3 text-xs sm:text-sm font-medium whitespace-nowrap transition-opacity duration-75 hover:opacity-90"
                    >
                      {mode.label}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: 'var(--reader-accent)' }}
                          className="absolute bottom-0 left-0 right-0 h-[2px]"
                        />
                      )}
                    </button>
                  );
                })}
              </div>

              <span
                style={{ color: 'var(--reader-muted)' }}
                className="hidden sm:inline-flex items-center gap-1.5 text-xs py-2"
              >
                <BookOpen className="w-3.5 h-3.5" aria-hidden="true" />
                {prefs.readingRuler ? (
                  <>
                    <span className="md:hidden">Reading Canvas</span>
                    <span className="hidden md:inline">Ruler Active (↑/↓)</span>
                  </>
                ) : (
                  <span>Reading Canvas</span>
                )}
              </span>
            </div>

            {/* Reading Body + Scoped Reading Ruler Overlay */}
            <ReadingRuler
              enabled={prefs.readingRuler}
              fontSize={prefs.fontSize}
              lineHeight={prefs.lineHeight}
            >
              <div className="p-6 sm:p-8">
                <div className={readingFontClass} style={readingTypographyStyle}>
                  {readerMode === 'eli5' && (
                    <div dir={langConfig.dir} className="max-w-[65ch] space-y-5">
                      {paragraphSentences.map((sentencesInP, idx) => (
                        <p key={idx}>{renderSentencesInParagraph(sentencesInP)}</p>
                      ))}
                    </div>
                  )}

                  {readerMode === 'summary' && (
                    <div className="max-w-[65ch]">
                      <h2
                        style={{ color: 'var(--reader-muted)' }}
                        className="text-xs font-semibold uppercase tracking-[0.06em] mb-4"
                      >
                        Core Takeaways
                      </h2>
                      <ol
                        style={{ borderColor: 'var(--reader-border)' }}
                        className="border-t divide-y"
                      >
                        {paragraphSentences.map((sentencesInP, idx) => (
                          <li
                            key={idx}
                            style={{ borderColor: 'var(--reader-border)' }}
                            className="py-4 flex items-baseline gap-4"
                          >
                            <span
                              style={{ color: 'var(--reader-accent)' }}
                              className="text-xs font-semibold tabular-nums shrink-0"
                            >
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <span dir={langConfig.dir} className="flex-1">
                              {renderSentencesInParagraph(sentencesInP)}
                            </span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  )}

                  {readerMode === 'source' && (
                    <div dir={langConfig.dir} className="max-w-[65ch] space-y-5">
                      {paragraphSentences.map((sentencesInP, idx) => (
                        <p key={idx}>{renderSentencesInParagraph(sentencesInP)}</p>
                      ))}
                    </div>
                  )}
                </div>

                {/* Inline Smart Glossary Popover (FR-06) */}
                <GlossaryPopover
                  item={inlinePopoverItem}
                  contentDir={langConfig.dir}
                  onClose={() => setInlinePopoverTerm(null)}
                />

                {/* Smart Glossary Index */}
                {studyPack.glossary.length > 0 && (
                  <div
                    style={{ borderColor: 'var(--reader-border)' }}
                    className="mt-8 pt-6 border-t"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                      <h2
                        style={{ color: 'var(--reader-muted)' }}
                        className="text-xs font-semibold uppercase tracking-[0.06em]"
                      >
                        Smart Glossary
                      </h2>
                      <span
                        style={{ color: 'var(--reader-muted)' }}
                        className="text-xs"
                      >
                        Select a term to inspect definition &amp; analogy
                      </span>
                    </div>

                    <div dir={langConfig.dir} className="flex flex-wrap gap-2 mb-4">
                      {studyPack.glossary.map((item) => {
                        const isSelected = activeGlossaryTerm === item.term;
                        return (
                          <button
                            key={item.term}
                            type="button"
                            aria-pressed={isSelected}
                            onClick={() => setActiveGlossaryTerm(item.term)}
                            style={
                              isSelected
                                ? {
                                    borderColor: 'var(--reader-accent)',
                                    backgroundColor: 'var(--reader-accent)',
                                    color: 'var(--reader-accent-ink)',
                                  }
                                : {
                                    borderColor: 'var(--reader-border)',
                                    backgroundColor: 'var(--reader-bg)',
                                    color: 'var(--reader-ink)',
                                  }
                            }
                            className="px-3 py-1.5 text-xs font-medium border rounded-sm transition-opacity duration-75 hover:opacity-90"
                          >
                            {item.term}
                          </button>
                        );
                      })}
                    </div>

                    {selectedGlossaryItem && (
                      <div
                        style={{
                          backgroundColor: 'var(--reader-surface)',
                          borderColor: 'var(--reader-border)',
                          color: 'var(--reader-ink)',
                        }}
                        className="p-4 border rounded-sm"
                      >
                        <p dir={langConfig.dir} className="text-sm font-semibold">
                          {selectedGlossaryItem.term}
                        </p>
                        <p dir={langConfig.dir} className="mt-1 text-sm leading-relaxed">
                          {selectedGlossaryItem.definition}
                        </p>
                        <p
                          style={{ color: 'var(--reader-muted)' }}
                          className="mt-2 text-xs leading-relaxed"
                        >
                          <span
                            style={{ color: 'var(--reader-accent)' }}
                            className="font-semibold"
                          >
                            Analogy:
                          </span>{' '}
                          <span dir={langConfig.dir}>{selectedGlossaryItem.analogy}</span>
                        </p>
                      </div>
                    )}
                  </div>
                )}
              </div>
            </ReadingRuler>
          </div>
        </article>

        {/* RIGHT PANE: Active Study Tools (Quiz | Flashcards) */}
        <aside
          aria-label="Active Study Tools"
          className={`lg:col-span-5 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm ${dimChromeClass}`}
        >
          {/* Study Tabs */}
          <div
            role="tablist"
            aria-label="Study activity mode"
            className="grid grid-cols-3 border-b border-[#E2E4E8]"
          >
            {STUDY_TABS.map((tab) => {
              const isActive = studyTab === tab.id;
              const count =
                tab.id === 'quiz'
                  ? studyPack.quiz.length
                  : tab.id === 'flashcards'
                  ? studyPack.flashcards.length
                  : null;
              return (
                <button
                  key={tab.id}
                  id={`study-tab-${tab.id}`}
                  role="tab"
                  type="button"
                  aria-selected={isActive}
                  aria-controls={`study-panel-${tab.id}`}
                  onClick={() => setStudyTab(tab.id)}
                  className={`relative py-3.5 px-2 sm:px-3 text-xs sm:text-sm font-medium flex items-center justify-center gap-1.5 transition-colors duration-75 border-r last:border-r-0 border-[#E2E4E8] ${
                    isActive
                      ? 'text-[#111214] bg-[#FFFFFF]'
                      : 'text-[#5A5F66] bg-[#F4F5F6]/40 hover:text-[#111214]'
                  }`}
                >
                  <span>{tab.label}</span>
                  {count !== null && (
                    <span className="text-[11px] px-1.5 py-0.5 border border-[#E2E4E8] rounded-sm bg-[#FFFFFF] text-[#5A5F66] tabular-nums">
                      {count}
                    </span>
                  )}
                  {isActive && (
                    <span
                      aria-hidden="true"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-[#0F766E]"
                    />
                  )}
                </button>
              );
            })}
          </div>

          <div hidden={studyTab !== 'quiz'}>
            <QuizPanel
              questions={studyPack.quiz}
              contentDir={langConfig.dir}
              onQuizComplete={onQuizComplete}
            />
          </div>

          <div hidden={studyTab !== 'flashcards'}>
            <FlashcardPanel
              cards={studyPack.flashcards}
              contentDir={langConfig.dir}
              onCardReviewed={onCardReviewed}
            />
          </div>

          <div hidden={studyTab !== 'feynman'}>
            <FeynmanPanel
              title={studyPack.title}
              summaryPoints={studyPack.summaryPoints}
              glossary={studyPack.glossary}
              languageCode={langConfig.code}
              isActiveTab={studyTab === 'feynman'}
              onFeynmanEvaluated={onFeynmanEvaluated}
            />
          </div>
        </aside>
      </div>
    </section>
  );
}
