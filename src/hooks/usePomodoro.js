import { useCallback, useEffect, useRef, useState } from 'react';
import { playPomodoroChime, primePomodoroAudio } from '../utils/pomodoroSound';

export const FOCUS_DURATION_SECONDS = 25 * 60;
export const BREAK_DURATION_SECONDS = 5 * 60;

export function formatTimerSeconds(totalSeconds) {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function usePomodoro({
  activeSessionId,
  isStudyingInWorkspace,
  timerSoundEnabled = true,
  onAddFocusSeconds,
}) {
  const [phase, setPhase] = useState('focus'); // 'focus' | 'break'
  const [secondsLeft, setSecondsLeft] = useState(FOCUS_DURATION_SECONDS);
  const [isRunning, setIsRunning] = useState(false);
  const [dimDistractions, setDimDistractions] = useState(false);
  const [completionNotice, setCompletionNotice] = useState('');

  const unrecordedFocusSecRef = useRef(0);
  const timerSoundEnabledRef = useRef(timerSoundEnabled);
  const shouldChimeRef = useRef(false);

  useEffect(() => {
    timerSoundEnabledRef.current = timerSoundEnabled;
  }, [timerSoundEnabled]);

  useEffect(() => {
    if (!completionNotice || !shouldChimeRef.current) return;
    shouldChimeRef.current = false;
    if (timerSoundEnabledRef.current) {
      playPomodoroChime();
    }
  }, [completionNotice]);

  const flushFocusSeconds = useCallback(() => {
    if (unrecordedFocusSecRef.current > 0 && activeSessionId) {
      onAddFocusSeconds(activeSessionId, unrecordedFocusSecRef.current);
      unrecordedFocusSecRef.current = 0;
    } else if (!activeSessionId) {
      unrecordedFocusSecRef.current = 0;
    }
  }, [activeSessionId, onAddFocusSeconds]);

  // Unified focus-time accounting loop: never double-counts between Pomodoro and passive reading
  useEffect(() => {
    const shouldTrackPassive =
      !isRunning && phase !== 'break' && isStudyingInWorkspace && Boolean(activeSessionId);
    const shouldTickTimer = isRunning;

    if (!shouldTickTimer && !shouldTrackPassive) {
      flushFocusSeconds();
      return undefined;
    }

    const intervalId = window.setInterval(() => {
      if (shouldTickTimer) {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            setIsRunning(false);
            shouldChimeRef.current = true;
            if (phase === 'focus') {
              unrecordedFocusSecRef.current += 1;
              flushFocusSeconds();
              setCompletionNotice('Focus session complete — take a 5-minute break.');
            } else {
              setCompletionNotice('Break complete — ready for another Focus block.');
            }
            return 0;
          }
          return prev - 1;
        });

        if (phase === 'focus' && activeSessionId) {
          unrecordedFocusSecRef.current += 1;
          if (unrecordedFocusSecRef.current >= 5) {
            flushFocusSeconds();
          }
        }
      } else if (shouldTrackPassive && document.visibilityState === 'visible') {
        unrecordedFocusSecRef.current += 1;
        if (unrecordedFocusSecRef.current >= 5) {
          flushFocusSeconds();
        }
      }
    }, 1000);

    function handleVisibilityChange() {
      if (document.visibilityState === 'hidden') {
        flushFocusSeconds();
      }
    }

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      flushFocusSeconds();
    };
  }, [
    isRunning,
    phase,
    isStudyingInWorkspace,
    activeSessionId,
    flushFocusSeconds,
  ]);

  const toggleRunning = useCallback(() => {
    if (!isRunning && timerSoundEnabledRef.current) {
      primePomodoroAudio();
    }
    shouldChimeRef.current = false;
    setCompletionNotice('');
    setSecondsLeft((prev) => {
      if (prev <= 0) {
        return phase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS;
      }
      return prev;
    });
    setIsRunning((prev) => !prev);
  }, [isRunning, phase]);

  const resetTimer = useCallback(() => {
    flushFocusSeconds();
    shouldChimeRef.current = false;
    setIsRunning(false);
    setCompletionNotice('');
    setSecondsLeft(
      phase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS
    );
  }, [phase, flushFocusSeconds]);

  const switchPhase = useCallback(
    (nextPhase) => {
      if (nextPhase === phase) return;
      flushFocusSeconds();
      shouldChimeRef.current = false;
      setIsRunning(false);
      setCompletionNotice('');
      setPhase(nextPhase);
      setSecondsLeft(
        nextPhase === 'focus' ? FOCUS_DURATION_SECONDS : BREAK_DURATION_SECONDS
      );
    },
    [phase, flushFocusSeconds]
  );

  const toggleDimDistractions = useCallback(() => {
    setDimDistractions((prev) => !prev);
  }, []);

  const dismissNotice = useCallback(() => {
    setCompletionNotice('');
  }, []);

  return {
    phase,
    secondsLeft,
    formattedTime: formatTimerSeconds(secondsLeft),
    isRunning,
    dimDistractions,
    isFocusDimmed: dimDistractions && isRunning && phase === 'focus',
    completionNotice,
    toggleRunning,
    resetTimer,
    switchPhase,
    toggleDimDistractions,
    dismissNotice,
  };
}
