import { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Check,
  FileText,
  Globe,
  Loader2,
  Upload,
  X,
} from 'lucide-react';
import { SAMPLE_MATERIALS } from '../data/sampleMaterials';
import {
  SUPPORTED_LANGUAGES,
  detectLanguageLocally,
  getLanguageConfig,
} from '../utils/languageConfig';

const MIN_WORDS = 20;

const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Paste or drop text/PDF',
    description: 'Load lecture notes, .txt files, or text PDFs locally.',
  },
  {
    step: '02',
    title: 'Adapt reading & listen',
    description: 'Tune fonts, Bionic prefixes, themes, ruler, and synced audio.',
  },
  {
    step: '03',
    title: 'Recall & track weak topics',
    description: 'Check retention via quizzes, flashcards, Feynman, and analytics.',
  },
];

function countWords(text) {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  const cjkChars = trimmed.match(/[\u4E00-\u9FFF]/g) || [];
  const withoutCjk = trimmed.replace(/[\u4E00-\u9FFF]+/g, ' ').trim();
  const nonCjkWords = withoutCjk ? withoutCjk.split(/\s+/).length : 0;
  return cjkChars.length + nonCjkWords;
}

export default function InputHub({
  inputText,
  selectedSampleId,
  outputLanguage = 'en',
  isGenerating = false,
  isLiveAvailable = false,
  onInputChange,
  onOutputLanguageChange,
  onLoadSample,
  onClear,
  onGenerate,
}) {
  const [validationError, setValidationError] = useState('');
  const [fileFeedback, setFileFeedback] = useState('');
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [isDraggingFile, setIsDraggingFile] = useState(false);
  const [dismissedDetectedLang, setDismissedDetectedLang] = useState(null);

  const fileInputRef = useRef(null);
  const dragDepthRef = useRef(0);

  const wordCount = countWords(inputText);
  const isBusy = isExtractingPdf || isGenerating;

  const effectiveOutputLanguage = isLiveAvailable ? outputLanguage : 'en';

  const detectedLangCode = useMemo(
    () => (isLiveAvailable ? detectLanguageLocally(inputText) : null),
    [inputText, isLiveAvailable]
  );

  const showLanguageSuggestion =
    isLiveAvailable &&
    Boolean(detectedLangCode) &&
    detectedLangCode !== effectiveOutputLanguage &&
    dismissedDetectedLang !== detectedLangCode &&
    !isBusy;

  const detectedLangConfig = detectedLangCode
    ? getLanguageConfig(detectedLangCode)
    : null;
  const selectedLangConfig = getLanguageConfig(effectiveOutputLanguage);

  function handleTextChange(event) {
    setValidationError('');
    setFileFeedback('');
    setDismissedDetectedLang(null);
    onInputChange(event.target.value);
  }

  async function processSelectedFile(file) {
    if (!file || isBusy) return;

    const lowerName = file.name.toLowerCase();
    const isTxt = lowerName.endsWith('.txt') || file.type === 'text/plain';
    const isPdf = lowerName.endsWith('.pdf') || file.type === 'application/pdf';

    if (!isTxt && !isPdf) {
      setFileFeedback('');
      setValidationError(
        'Unsupported file type. Please choose or drop a plain text (.txt) or text-based PDF (.pdf) file.'
      );
      return;
    }

    if (isTxt) {
      const reader = new FileReader();
      reader.onload = (loadEvent) => {
        const content = String(loadEvent.target?.result ?? '');
        setValidationError('');
        setDismissedDetectedLang(null);
        setFileFeedback(`Loaded file: ${file.name}`);
        onInputChange(content);
      };
      reader.onerror = () => {
        setValidationError(
          'Unable to read the selected text file. Please paste the text directly.'
        );
      };
      reader.readAsText(file);
      return;
    }

    setValidationError('');
    setFileFeedback('');
    setIsExtractingPdf(true);

    try {
      const { extractTextFromPdf } = await import('../utils/pdfExtractor.js');
      const result = await extractTextFromPdf(file);
      setDismissedDetectedLang(null);
      onInputChange(result.text);
      setFileFeedback(
        result.wasTruncated
          ? `Extracted ${result.processedPages} of ${result.pageCount} pages from ${file.name} (25-page limit).`
          : `Extracted ${result.processedPages} ${
              result.processedPages === 1 ? 'page' : 'pages'
            } from ${file.name}.`
      );
    } catch (error) {
      setValidationError(
        error?.message ||
          'Unable to extract text from this PDF. Please paste the text directly.'
      );
    } finally {
      setIsExtractingPdf(false);
    }
  }

  async function handleFileUpload(event) {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await processSelectedFile(file);
  }

  function hasFilePayload(event) {
    const types = event.dataTransfer?.types;
    if (!types) return false;
    return Array.from(types).includes('Files');
  }

  function handleDragEnter(event) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current += 1;
    if (!isBusy) {
      setIsDraggingFile(true);
    }
  }

  function handleDragOver(event) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.stopPropagation();
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = isBusy ? 'none' : 'copy';
    }
  }

  function handleDragLeave(event) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
    if (dragDepthRef.current === 0) {
      setIsDraggingFile(false);
    }
  }

  async function handleDrop(event) {
    if (!hasFilePayload(event)) return;
    event.preventDefault();
    event.stopPropagation();
    dragDepthRef.current = 0;
    setIsDraggingFile(false);

    if (isBusy) return;
    const droppedFile = event.dataTransfer?.files?.[0];
    if (droppedFile) {
      await processSelectedFile(droppedFile);
    }
  }

  function handleSampleSelect(sample) {
    if (isBusy) return;
    setValidationError('');
    setDismissedDetectedLang(null);
    setFileFeedback(`Loaded sample: ${sample.title}`);
    onOutputLanguageChange?.('en');
    onLoadSample(sample);
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (isBusy) return;

    if (wordCount < MIN_WORDS) {
      setValidationError(
        `Please enter at least ${MIN_WORDS} words (currently ${wordCount}) or select a sample material below.`
      );
      return;
    }

    setValidationError('');
    onGenerate();
  }

  return (
    <section
      id="panel-workspace"
      role="tabpanel"
      aria-labelledby="nav-tab-workspace"
      className="editorial-enter max-w-[1160px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14"
    >
      {/* Editorial Intro */}
      <div className="max-w-2xl mb-8 sm:mb-10">
        <p className="text-xs font-medium uppercase tracking-[0.08em] text-[#5A5F66] mb-3 tabular-nums">
          01 / Input Hub
        </p>
        <h1 className="font-display text-3xl sm:text-[38px] font-semibold text-[#111214] leading-[1.14] tracking-[-0.02em]">
          Distill dense study text into calm, accessible comprehension.
        </h1>
        <p className="mt-3 text-base text-[#5A5F66] leading-relaxed">
          Paste lecture notes, upload a{' '}
          <code className="text-xs px-1 py-0.5 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm text-[#111214]">
            .txt
          </code>{' '}
          or text-based{' '}
          <code className="text-xs px-1 py-0.5 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm text-[#111214]">
            .pdf
          </code>{' '}
          reading, or load an academic sample below to open the split-pane study workspace.
        </p>
      </div>

      {/* Primary Input Module (supports desktop drag & drop for .txt / .pdf) */}
      <form
        onSubmit={handleSubmit}
        onDragEnter={handleDragEnter}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        noValidate
        className={`relative bg-[#FFFFFF] border rounded-sm transition-colors duration-75 ${
          isDraggingFile && !isBusy ? 'border-[#0F766E]' : 'border-[#E2E4E8]'
        }`}
      >
        {/* Editorial Drag-and-Drop Overlay */}
        {isDraggingFile && !isBusy && (
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 bg-[#FFFFFF]/95 border-2 border-dashed border-[#0F766E] rounded-sm flex flex-col items-center justify-center gap-2 p-6 text-center"
          >
            <Upload className="w-5 h-5 text-[#0F766E]" />
            <p className="font-display text-sm font-semibold text-[#111214]">
              Drop .txt or .pdf file to load
            </p>
            <p className="text-xs text-[#5A5F66]">
              Text is extracted locally inside your browser
            </p>
          </div>
        )}

        {/* Toolbar */}
        <div className="px-4 sm:px-6 py-3 border-b border-[#E2E4E8] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <label
              htmlFor="study-material-input"
              className="text-xs font-semibold uppercase tracking-[0.06em] text-[#111214]"
            >
              Source Material
            </label>
            <span aria-hidden="true" className="h-3.5 w-px bg-[#E2E4E8]" />
            <span className="text-xs text-[#5A5F66] tabular-nums">
              {wordCount} {wordCount === 1 ? 'word' : 'words'}
              {wordCount < MIN_WORDS ? ` · min ${MIN_WORDS}` : ' · ready'}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <span className="hidden md:inline text-[11px] text-[#5A5F66]">
              or drag &amp; drop
            </span>

            <input
              ref={fileInputRef}
              id="study-file-upload"
              type="file"
              accept=".txt,.pdf,text/plain,application/pdf"
              onChange={handleFileUpload}
              disabled={isBusy}
              className="sr-only"
            />
            <button
              type="button"
              disabled={isBusy}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#111214] bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm hover:bg-[#F4F5F6] disabled:opacity-50 transition-colors duration-75"
            >
              {isExtractingPdf ? (
                <Loader2 className="w-3.5 h-3.5 text-[#0F766E] animate-spin" aria-hidden="true" />
              ) : (
                <Upload className="w-3.5 h-3.5 text-[#5A5F66]" aria-hidden="true" />
              )}
              <span>{isExtractingPdf ? 'Extracting PDF…' : 'Upload .txt / .pdf'}</span>
            </button>

            {inputText.length > 0 && (
              <button
                type="button"
                disabled={isBusy}
                onClick={() => {
                  setValidationError('');
                  setFileFeedback('');
                  setDismissedDetectedLang(null);
                  onClear();
                }}
                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5A5F66] hover:text-[#111214] disabled:opacity-50 border border-transparent hover:border-[#E2E4E8] rounded-sm transition-colors duration-75"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {/* Textarea */}
        <div className="p-4 sm:p-6">
          <textarea
            id="study-material-input"
            value={inputText}
            onChange={handleTextChange}
            disabled={isExtractingPdf}
            rows={9}
            placeholder="Paste lecture notes, textbook excerpts, or legal/scientific passages here..."
            aria-describedby={validationError ? 'input-validation-error' : 'input-helper-status'}
            aria-invalid={Boolean(validationError)}
            className="w-full min-h-[210px] resize-y bg-[#FFFFFF] text-[15px] leading-[1.7] text-[#111214] placeholder:text-[#5A5F66]/70 disabled:opacity-60 focus:outline-none"
          />
        </div>

        {/* Calm Language Detection Confirmation Strip */}
        {showLanguageSuggestion && detectedLangConfig && (
          <div
            role="status"
            aria-live="polite"
            className="px-4 sm:px-6 py-2.5 border-t border-[#E2E4E8] bg-[#0F766E]/[0.04] flex flex-wrap items-center justify-between gap-3"
          >
            <p className="inline-flex items-center gap-2 text-xs text-[#111214]">
              <Globe className="w-3.5 h-3.5 text-[#0F766E] shrink-0" aria-hidden="true" />
              <span>
                Detected{' '}
                <strong className="font-semibold">
                  {detectedLangConfig.label}
                </strong>{' '}
                text — generate study pack in {detectedLangConfig.label}?
              </span>
            </p>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onOutputLanguageChange?.(detectedLangCode);
                  setDismissedDetectedLang(null);
                }}
                className="px-2.5 py-1 text-xs font-medium bg-[#0F766E] text-[#FFFFFF] rounded-sm hover:bg-[#0D655E] transition-colors duration-75"
              >
                Use {detectedLangConfig.label}
              </button>
              <button
                type="button"
                onClick={() => setDismissedDetectedLang(detectedLangCode)}
                className="px-2.5 py-1 text-xs font-medium bg-[#FFFFFF] text-[#5A5F66] border border-[#E2E4E8] rounded-sm hover:text-[#111214] transition-colors duration-75"
              >
                Keep {selectedLangConfig.label}
              </button>
            </div>
          </div>
        )}

        {/* Footer Action Bar */}
        <div className="px-4 sm:px-6 py-3.5 border-t border-[#E2E4E8] bg-[#F4F5F6]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-h-[20px] flex items-center" aria-live="polite">
            {isExtractingPdf ? (
              <p
                id="input-helper-status"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#0F766E]"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>Extracting selectable text from PDF…</span>
              </p>
            ) : isGenerating ? (
              <p
                id="input-helper-status"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#0F766E]"
              >
                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" aria-hidden="true" />
                <span>
                  {isLiveAvailable
                    ? `Generating structured study pack in ${selectedLangConfig.label} via Gemini…`
                    : 'Preparing Demo Mode study pack…'}
                </span>
              </p>
            ) : validationError ? (
              <p
                id="input-validation-error"
                role="alert"
                className="inline-flex items-center gap-2 text-xs font-medium text-[#B91C1C]"
              >
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{validationError}</span>
              </p>
            ) : fileFeedback ? (
              <p
                id="input-helper-status"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#0F766E]"
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{fileFeedback}</span>
              </p>
            ) : !isLiveAvailable ? (
              <p id="input-helper-status" className="text-xs text-[#5A5F66]">
                Demo Mode active — zero external data storage.
              </p>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 shrink-0">
            <div className="inline-flex flex-wrap items-center gap-2">
              <label
                htmlFor="output-language-select"
                className="text-xs font-medium text-[#5A5F66] whitespace-nowrap"
              >
                Output Language
              </label>
              <select
                id="output-language-select"
                value={effectiveOutputLanguage}
                disabled={isBusy || !isLiveAvailable}
                title={
                  !isLiveAvailable
                    ? 'Connect Gemini API to enable multilingual output'
                    : 'Select output language'
                }
                onChange={(event) => {
                  setDismissedDetectedLang(null);
                  onOutputLanguageChange?.(event.target.value);
                }}
                className="h-[38px] px-2.5 text-xs font-medium text-[#111214] bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm focus:border-[#0F766E] focus:outline-none disabled:bg-[#F4F5F6] disabled:text-[#5A5F66] disabled:opacity-80"
              >
                {SUPPORTED_LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.label}
                  </option>
                ))}
              </select>
              {!isLiveAvailable && (
                <span
                  title="Connect Gemini API to enable multilingual output"
                  className="text-[11px] text-[#5A5F66] whitespace-nowrap"
                >
                  English only in Demo Mode
                </span>
              )}
            </div>

            <button
              type="submit"
              disabled={isBusy}
              className="inline-flex items-center justify-center gap-2 px-5 py-2.5 text-sm font-medium text-[#FFFFFF] bg-[#0F766E] hover:bg-[#0D655E] disabled:opacity-60 active:translate-y-[1px] rounded-sm transition-all duration-75 shrink-0"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating Study Pack…</span>
                </>
              ) : (
                <>
                  <span>Simplify &amp; Generate Study Pack</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </>
              )}
            </button>
          </div>
        </div>
      </form>

      {/* Sample Materials Grid */}
      <div className="mt-10 sm:mt-12">
        <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
          <h2 className="font-display text-sm font-semibold uppercase tracking-[0.06em] text-[#111214]">
            Sample Materials
          </h2>
          <p className="text-xs text-[#5A5F66]">
            Select a discipline to load curated English study text immediately
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm divide-y md:divide-y-0 md:divide-x divide-[#E2E4E8]">
          {SAMPLE_MATERIALS.map((sample) => {
            const isSelected = selectedSampleId === sample.id;
            return (
              <button
                key={sample.id}
                type="button"
                disabled={isBusy}
                onClick={() => handleSampleSelect(sample)}
                aria-pressed={isSelected}
                className={`group text-left p-6 flex flex-col justify-between gap-6 transition-colors duration-75 disabled:opacity-60 ${
                  isSelected
                    ? 'bg-[#0F766E]/[0.04]'
                    : 'bg-[#FFFFFF] hover:bg-[#F4F5F6]/70'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2 mb-4">
                    <span className="text-xs font-medium text-[#5A5F66] tabular-nums">
                      {sample.index}
                    </span>
                    <span
                      className={`text-[11px] font-medium px-2 py-0.5 border rounded-sm ${
                        isSelected
                          ? 'border-[#0F766E] text-[#0F766E] bg-[#FFFFFF]'
                          : 'border-[#E2E4E8] text-[#5A5F66] bg-[#F4F5F6]/60'
                      }`}
                    >
                      {sample.discipline}
                    </span>
                  </div>

                  <h3 className="font-display text-base font-semibold text-[#111214] leading-snug tracking-[-0.015em] group-hover:text-[#0F766E] transition-colors duration-75">
                    {sample.title}
                  </h3>

                  <p className="mt-2 text-sm text-[#5A5F66] leading-relaxed">
                    {sample.excerpt}
                  </p>
                </div>

                <div className="pt-4 border-t border-[#E2E4E8] flex items-center justify-between gap-2 text-xs">
                  <span className="inline-flex items-center gap-1.5 text-[#5A5F66]">
                    <FileText className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{sample.meta}</span>
                  </span>
                  <span
                    className={`font-medium inline-flex items-center gap-1 transition-transform duration-75 group-hover:translate-x-0.5 ${
                      isSelected ? 'text-[#0F766E]' : 'text-[#111214]'
                    }`}
                  >
                    <span>{isSelected ? 'Loaded' : 'Load sample'}</span>
                    <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* Calm 3-Step Overview Strip */}
        <ol
          aria-label="How KlarRead works"
          className="mt-6 bg-[#FFFFFF] border border-[#E2E4E8] rounded-sm grid grid-cols-1 md:grid-cols-3 divide-y md:divide-y-0 md:divide-x divide-[#E2E4E8]"
        >
          {HOW_IT_WORKS_STEPS.map((item) => (
            <li key={item.step} className="px-4 py-3.5 sm:px-5 flex items-start gap-3">
              <span className="text-[11px] font-medium text-[#5A5F66] tabular-nums pt-0.5 shrink-0">
                {item.step}
              </span>
              <div className="min-w-0">
                <p className="text-xs font-semibold text-[#111214]">{item.title}</p>
                <p className="mt-0.5 text-xs text-[#5A5F66] leading-snug">
                  {item.description}
                </p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
