let sharedAudioContext = null;

function getAudioContext() {
  if (typeof window === 'undefined') return null;
  const AudioCtx = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtx) return null;

  try {
    if (!sharedAudioContext || sharedAudioContext.state === 'closed') {
      sharedAudioContext = new AudioCtx();
    }
    return sharedAudioContext;
  } catch {
    return null;
  }
}

/**
 * Unlocks/resumes Web Audio during a user gesture (Start or Test click)
 * so completion chimes are allowed when the timer expires.
 */
export function primePomodoroAudio() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  } catch {
    // Graceful no-op in restricted browser contexts.
  }
}

function scheduleTone(ctx, startTime, frequency, peakGain, duration) {
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(frequency, startTime);

  gain.gain.setValueAtTime(0.0001, startTime);
  gain.gain.linearRampToValueAtTime(peakGain, startTime + 0.025);
  gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(startTime);
  osc.stop(startTime + duration + 0.02);
}

/**
 * Plays a gentle, sensory-friendly 2-note harmonic chime (C5 -> E5, <= 0.12 gain).
 */
export function playPomodoroChime() {
  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const triggerNotes = () => {
      const now = ctx.currentTime + 0.01;
      scheduleTone(ctx, now, 523.25, 0.09, 0.55);
      scheduleTone(ctx, now + 0.18, 659.25, 0.11, 0.72);
    };

    if (ctx.state === 'suspended') {
      ctx
        .resume()
        .then(triggerNotes)
        .catch(() => {});
      return;
    }

    triggerNotes();
  } catch {
    // Graceful no-op if audio playback is blocked or unsupported.
  }
}
