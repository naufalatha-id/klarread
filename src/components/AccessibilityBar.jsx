import { useState } from 'react';
import { ChevronDown, Eye, RotateCcw, SlidersHorizontal, Sparkles } from 'lucide-react';
import { DEFAULT_READING_PREFS } from '../hooks/useReadingPrefs';

const THEME_OPTIONS = [
  {
    id: 'white',
    label: 'Studio White',
    swatchBg: '#FFFFFF',
    swatchBorder: '#CBD5E1',
    innerMark: null,
  },
  {
    id: 'cream',
    label: 'Warm Cream',
    swatchBg: '#FAF6EE',
    swatchBorder: '#D4C6AD',
    innerMark: null,
  },
  {
    id: 'mint',
    label: 'Soft Mint',
    swatchBg: '#EEF5F2',
    swatchBorder: '#A9C8BA',
    innerMark: null,
  },
  {
    id: 'dark',
    label: 'Dark Slate',
    swatchBg: '#181A1F',
    swatchBorder: '#181A1F',
    innerMark: null,
  },
  {
    id: 'contrast',
    label: 'High Contrast',
    swatchBg: '#000000',
    swatchBorder: '#000000',
    innerMark: '#FFFFFF',
  },
];

export default function AccessibilityBar({
  prefs,
  bionicSupported = true,
  onUpdatePref,
  onReset,
}) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isDefault =
    prefs.fontFamily === DEFAULT_READING_PREFS.fontFamily &&
    prefs.fontSize === DEFAULT_READING_PREFS.fontSize &&
    prefs.lineHeight === DEFAULT_READING_PREFS.lineHeight &&
    prefs.letterSpacing === DEFAULT_READING_PREFS.letterSpacing &&
    prefs.theme === DEFAULT_READING_PREFS.theme &&
    prefs.bionicReading === DEFAULT_READING_PREFS.bionicReading &&
    prefs.readingRuler === DEFAULT_READING_PREFS.readingRuler;

  return (
    <div
      aria-label="Reading accessibility controls"
      className="bg-[#FFFFFF] border-b border-[#E2E4E8] text-[#111214]"
    >
      {/* Mobile Compact Header */}
      <div className="sm:hidden px-4 py-2.5 flex items-center justify-between gap-2">
        <button
          type="button"
          aria-expanded={mobileOpen}
          aria-controls="accessibility-controls-body"
          onClick={() => setMobileOpen((prev) => !prev)}
          className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.05em] text-[#111214]"
        >
          <SlidersHorizontal className="w-3.5 h-3.5 text-[#0F766E]" aria-hidden="true" />
          <span>Accessibility</span>
          <ChevronDown
            className={`w-3.5 h-3.5 text-[#5A5F66] transition-transform duration-75 ${
              mobileOpen ? 'rotate-180' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-pressed={prefs.bionicReading}
            title={
              bionicSupported
                ? 'Toggle Bionic Reading fixation prefixes'
                : 'Bionic Reading skipped for Arabic / Chinese scripts'
            }
            onClick={() => onUpdatePref('bionicReading', !prefs.bionicReading)}
            className={`px-2 py-1 text-[11px] font-medium border rounded-sm transition-colors duration-75 ${
              prefs.bionicReading && bionicSupported
                ? 'border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]'
                : !bionicSupported
                ? 'border-[#E2E4E8] bg-[#F4F5F6] text-[#5A5F66]'
                : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214]'
            }`}
          >
            Bionic
          </button>
          <button
            type="button"
            aria-pressed={prefs.readingRuler}
            onClick={() => onUpdatePref('readingRuler', !prefs.readingRuler)}
            className={`px-2 py-1 text-[11px] font-medium border rounded-sm transition-colors duration-75 ${
              prefs.readingRuler
                ? 'border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]'
                : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214]'
            }`}
          >
            Ruler
          </button>
        </div>
      </div>

      {/* Full Toolbar Controls */}
      <div
        id="accessibility-controls-body"
        className={`${
          mobileOpen ? 'block border-t border-[#E2E4E8]' : 'hidden'
        } sm:block px-4 sm:px-6 py-3`}
      >
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          {/* Font Family Switcher + Quick Toggles */}
          <div className="flex flex-wrap items-center gap-2">
            <div
              role="group"
              aria-label="Reading font family"
              className="inline-flex border border-[#E2E4E8] rounded-sm overflow-hidden"
            >
              <button
                type="button"
                aria-pressed={prefs.fontFamily === 'sans'}
                onClick={() => onUpdatePref('fontFamily', 'sans')}
                title="Editorial Sans font"
                className={`px-2.5 py-1 text-xs font-medium transition-colors duration-75 ${
                  prefs.fontFamily === 'sans'
                    ? 'bg-[#0F766E] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#5A5F66] hover:text-[#111214]'
                }`}
              >
                Sans
              </button>
              <button
                type="button"
                aria-pressed={prefs.fontFamily === 'dyslexic'}
                onClick={() => onUpdatePref('fontFamily', 'dyslexic')}
                title="Dyslexia-friendly font (OpenDyslexic / Atkinson Hyperlegible)"
                className={`px-2.5 py-1 text-xs font-medium border-l border-[#E2E4E8] transition-colors duration-75 ${
                  prefs.fontFamily === 'dyslexic'
                    ? 'bg-[#0F766E] text-[#FFFFFF]'
                    : 'bg-[#FFFFFF] text-[#5A5F66] hover:text-[#111214]'
                }`}
              >
                Dyslexic
              </button>
            </div>

            <button
              type="button"
              aria-pressed={prefs.bionicReading}
              onClick={() => onUpdatePref('bionicReading', !prefs.bionicReading)}
              title={
                bionicSupported
                  ? 'Toggle Bionic Reading fixation prefixes'
                  : 'Bionic Reading skipped for Arabic / Chinese scripts'
              }
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border rounded-sm transition-colors duration-75 ${
                prefs.bionicReading && bionicSupported
                  ? 'border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]'
                  : !bionicSupported
                  ? 'border-[#E2E4E8] bg-[#F4F5F6] text-[#5A5F66]'
                  : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
              }`}
            >
              <Sparkles className="w-3 h-3" aria-hidden="true" />
              <span>Bionic</span>
            </button>

            <button
              type="button"
              aria-pressed={prefs.readingRuler}
              onClick={() => onUpdatePref('readingRuler', !prefs.readingRuler)}
              title="Toggle Reading Ruler focus spotlight"
              className={`hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium border rounded-sm transition-colors duration-75 ${
                prefs.readingRuler
                  ? 'border-[#0F766E] bg-[#0F766E] text-[#FFFFFF]'
                  : 'border-[#E2E4E8] bg-[#FFFFFF] text-[#111214] hover:bg-[#F4F5F6]'
              }`}
            >
              <Eye className="w-3 h-3" aria-hidden="true" />
              <span>Ruler</span>
            </button>
          </div>

          {/* 5 Flat Theme Swatches + Reset */}
          <div className="flex items-center gap-3">
            <div
              role="group"
              aria-label="Reading color theme"
              className="flex items-center gap-1.5"
            >
              {THEME_OPTIONS.map((themeOption) => {
                const isActive = prefs.theme === themeOption.id;
                return (
                  <button
                    key={themeOption.id}
                    type="button"
                    aria-label={`${themeOption.label} theme`}
                    aria-pressed={isActive}
                    title={themeOption.label}
                    onClick={() => onUpdatePref('theme', themeOption.id)}
                    style={{
                      backgroundColor: themeOption.swatchBg,
                      borderColor: themeOption.swatchBorder,
                    }}
                    className={`w-5 h-5 rounded-sm border flex items-center justify-center transition-transform duration-75 ${
                      isActive
                        ? 'ring-2 ring-[#0F766E] ring-offset-1 scale-105'
                        : 'hover:scale-105'
                    }`}
                  >
                    {themeOption.innerMark && (
                      <span
                        aria-hidden="true"
                        style={{ backgroundColor: themeOption.innerMark }}
                        className="w-1.5 h-1.5 rounded-xs"
                      />
                    )}
                  </button>
                );
              })}
            </div>

            <span aria-hidden="true" className="h-4 w-px bg-[#E2E4E8]" />

            <button
              type="button"
              onClick={onReset}
              disabled={isDefault}
              title="Reset reading preferences to defaults"
              aria-label="Reset reading preferences"
              className="inline-flex items-center gap-1 px-2 py-1 text-xs font-medium text-[#5A5F66] hover:text-[#111214] disabled:opacity-40 disabled:pointer-events-none border border-transparent hover:border-[#E2E4E8] rounded-sm transition-colors duration-75"
            >
              <RotateCcw className="w-3 h-3" aria-hidden="true" />
              <span>Reset</span>
            </button>
          </div>
        </div>

        {/* Typography Sliders Row */}
        <div className="mt-3 pt-2.5 border-t border-[#E2E4E8] grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-5">
          {/* Font Size */}
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="pref-font-size"
              className="text-[11px] font-medium text-[#5A5F66] whitespace-nowrap w-11"
            >
              Size
            </label>
            <input
              id="pref-font-size"
              type="range"
              min={14}
              max={24}
              step={1}
              value={prefs.fontSize}
              onChange={(e) => onUpdatePref('fontSize', Number(e.target.value))}
              className="w-full h-1.5 accent-[#0F766E] cursor-pointer"
            />
            <span className="text-[11px] font-medium text-[#111214] tabular-nums w-9 text-right">
              {prefs.fontSize}px
            </span>
          </div>

          {/* Line Height */}
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="pref-line-height"
              className="text-[11px] font-medium text-[#5A5F66] whitespace-nowrap w-11"
            >
              Line
            </label>
            <input
              id="pref-line-height"
              type="range"
              min={1.4}
              max={2.2}
              step={0.1}
              value={prefs.lineHeight}
              onChange={(e) => onUpdatePref('lineHeight', Number(e.target.value))}
              className="w-full h-1.5 accent-[#0F766E] cursor-pointer"
            />
            <span className="text-[11px] font-medium text-[#111214] tabular-nums w-9 text-right">
              {prefs.lineHeight.toFixed(1)}
            </span>
          </div>

          {/* Letter Spacing */}
          <div className="flex items-center gap-2.5">
            <label
              htmlFor="pref-letter-spacing"
              className="text-[11px] font-medium text-[#5A5F66] whitespace-nowrap w-11"
            >
              Space
            </label>
            <input
              id="pref-letter-spacing"
              type="range"
              min={0}
              max={0.12}
              step={0.01}
              value={prefs.letterSpacing}
              onChange={(e) =>
                onUpdatePref('letterSpacing', Number(e.target.value))
              }
              className="w-full h-1.5 accent-[#0F766E] cursor-pointer"
            />
            <span className="text-[11px] font-medium text-[#111214] tabular-nums w-11 text-right">
              {prefs.letterSpacing.toFixed(2)}em
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
