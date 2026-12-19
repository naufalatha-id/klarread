import { useCallback, useEffect, useState } from 'react';

export const PREFS_STORAGE_KEY = 'klarread_prefs';

export const VALID_FONT_FAMILIES = ['sans', 'dyslexic'];
export const VALID_THEMES = ['white', 'cream', 'mint', 'dark', 'contrast'];

export const DEFAULT_READING_PREFS = Object.freeze({
  fontFamily: 'sans',
  fontSize: 16,
  lineHeight: 1.7,
  letterSpacing: 0,
  theme: 'white',
  bionicReading: false,
  readingRuler: false,
  showTimerClock: true,
  timerSoundEnabled: true,
});

function clampNumber(value, min, max, fallback, precision = 2) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  const clamped = Math.min(max, Math.max(min, num));
  const factor = 10 ** precision;
  return Math.round(clamped * factor) / factor;
}

export function sanitizeReadingPrefs(raw) {
  if (!raw || typeof raw !== 'object') {
    return { ...DEFAULT_READING_PREFS };
  }

  return {
    fontFamily: VALID_FONT_FAMILIES.includes(raw.fontFamily)
      ? raw.fontFamily
      : DEFAULT_READING_PREFS.fontFamily,
    fontSize: clampNumber(raw.fontSize, 14, 24, DEFAULT_READING_PREFS.fontSize, 0),
    lineHeight: clampNumber(raw.lineHeight, 1.4, 2.2, DEFAULT_READING_PREFS.lineHeight, 2),
    letterSpacing: clampNumber(
      raw.letterSpacing,
      0,
      0.12,
      DEFAULT_READING_PREFS.letterSpacing,
      2
    ),
    theme: VALID_THEMES.includes(raw.theme)
      ? raw.theme
      : DEFAULT_READING_PREFS.theme,
    bionicReading:
      typeof raw.bionicReading === 'boolean'
        ? raw.bionicReading
        : DEFAULT_READING_PREFS.bionicReading,
    readingRuler:
      typeof raw.readingRuler === 'boolean'
        ? raw.readingRuler
        : DEFAULT_READING_PREFS.readingRuler,
    showTimerClock:
      typeof raw.showTimerClock === 'boolean'
        ? raw.showTimerClock
        : DEFAULT_READING_PREFS.showTimerClock,
    timerSoundEnabled:
      typeof raw.timerSoundEnabled === 'boolean'
        ? raw.timerSoundEnabled
        : DEFAULT_READING_PREFS.timerSoundEnabled,
  };
}

function readStoredPrefs() {
  try {
    const serialized = window.localStorage.getItem(PREFS_STORAGE_KEY);
    if (!serialized) return { ...DEFAULT_READING_PREFS };
    const parsed = JSON.parse(serialized);
    return sanitizeReadingPrefs(parsed);
  } catch {
    return { ...DEFAULT_READING_PREFS };
  }
}

export function useReadingPrefs() {
  const [prefs, setPrefs] = useState(readStoredPrefs);

  useEffect(() => {
    try {
      window.localStorage.setItem(PREFS_STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // Ignore storage quota or private-browsing write errors gracefully.
    }
  }, [prefs]);

  const updatePref = useCallback((key, value) => {
    setPrefs((prev) => sanitizeReadingPrefs({ ...prev, [key]: value }));
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs({ ...DEFAULT_READING_PREFS });
  }, []);

  return {
    prefs,
    updatePref,
    resetPrefs,
  };
}
