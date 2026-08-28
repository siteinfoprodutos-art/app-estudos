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

export type SoundType = 'sino' | 'digital' | 'zen' | 'energia';

/**
 * Plays a selectable sound when a focus session completes
 */
export function playFocusCompleteSound(volume = 0.8, soundType: SoundType = 'sino') {
  const ctx = getAudioContext();
  if (!ctx) return;

  const now = ctx.currentTime;
  const masterGain = ctx.createGain();
  masterGain.gain.setValueAtTime(volume * 0.4, now);
  masterGain.connect(ctx.destination);

  if (soundType === 'digital') {
    // Triple digital clean beep
    const beeps = [880, 880, 1760];
    beeps.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const startTime = now + index * 0.14;

      osc.type = 'square';
      osc.frequency.setValueAtTime(freq, startTime);

      noteGain.gain.setValueAtTime(0, startTime);
      noteGain.gain.linearRampToValueAtTime(0.3, startTime + 0.01);
      noteGain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.09);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      osc.stop(startTime + 0.1);
    });
    return;
  }

  if (soundType === 'zen') {
    // Deep Tibetan singing bowl harmonic resonance
    const fundamental = 432; // Calming frequency
    const harmonics = [1, 2.76, 5.4, 8.1];

    harmonics.forEach((mult, index) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();

      osc.type = 'sine';
      osc.frequency.setValueAtTime(fundamental * mult, now);

      const initGain = 0.6 / (index + 1);
      noteGain.gain.setValueAtTime(0, now);
      noteGain.gain.linearRampToValueAtTime(initGain, now + 0.05);
      noteGain.gain.exponentialRampToValueAtTime(0.0001, now + 3.0);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(now);
      osc.stop(now + 3.2);
    });
    return;
  }

  if (soundType === 'energia') {
    // Triumphant ascending fanfare chord
    const fanfareNotes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    fanfareNotes.forEach((freq, index) => {
      const osc = ctx.createOscillator();
      const noteGain = ctx.createGain();
      const startTime = now + index * 0.1;

      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, startTime);

      noteGain.gain.setValueAtTime(0, startTime);
      noteGain.gain.linearRampToValueAtTime(0.6, startTime + 0.02);
      noteGain.gain.exponentialRampToValueAtTime(0.001, startTime + 1.2);

      osc.connect(noteGain);
      noteGain.connect(masterGain);

      osc.start(startTime);
      osc.stop(startTime + 1.4);
    });
    return;
  }

  // Default: 'sino' - Harmonic chord progression (F6, A6, C7, E7)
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
