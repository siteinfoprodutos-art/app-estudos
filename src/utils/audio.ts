// Pure Web Audio API tone generator - no external audio files required!

let audioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (!audioCtx) {
      const AudioCtxClass = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtxClass) {
        audioCtx = new AudioCtxClass();
      }
    }
    if (audioCtx && audioCtx.state === 'suspended') {
      audioCtx.resume();
    }
    return audioCtx;
  } catch {
    return null;
  }
}

/**
 * Plays a soft, calming bell chime when a focus session completes
 */
export function playFocusCompleteSound(volume = 0.8) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(volume * 0.4, now);
  masterGain.connect(ctx.destination);

  // Harmonic chord progression (F6, A6, C7, E7)
  const notes = [1396.91, 1760.00, 2093.00, 2637.02];

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + index * 0.12);

    noteGain.gain.setValueAtTime(0, now + index * 0.12);
    noteGain.gain.linearRampToValueAtTime(0.8 / (index + 1), now + index * 0.12 + 0.02);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.12 + 1.6);

    osc.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now + index * 0.12);
    osc.stop(now + index * 0.12 + 1.8);
  });
}

/**
 * Plays a quick, subtle start chime
 */
export function playStartSound(volume = 0.8) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(volume * 0.3, now);
  masterGain.connect(ctx.destination);

  const notes = [523.25, 659.25, 783.99]; // C5, E5, G5

  notes.forEach((freq, index) => {
    const osc = ctx.createOscillator();
    const noteGain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now + index * 0.06);

    noteGain.gain.setValueAtTime(0, now + index * 0.06);
    noteGain.gain.linearRampToValueAtTime(0.6, now + index * 0.06 + 0.015);
    noteGain.gain.exponentialRampToValueAtTime(0.001, now + index * 0.06 + 0.5);

    osc.connect(noteGain);
    noteGain.connect(masterGain);

    osc.start(now + index * 0.06);
    osc.stop(now + index * 0.06 + 0.6);
  });
}

/**
 * Plays a soft click sound for UI feedback
 */
export function playClickSound(volume = 0.5) {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();

  osc.type = 'triangle';
  osc.frequency.setValueAtTime(440, now);
  osc.frequency.exponentialRampToValueAtTime(220, now + 0.04);

  gain.gain.setValueAtTime(volume * 0.2, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.04);

  osc.connect(gain);
  gain.connect(ctx.destination);

  osc.start(now);
  osc.stop(now + 0.05);
}
