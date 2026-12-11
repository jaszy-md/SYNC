import { gameplayAudio } from '../../../core/audio.js';

// Synthesized placeholders (no new audio files). Optional audio never affects gameplay.
function tone(type, from, to, duration, volume, delay = 0) {
  const context = gameplayAudio.context;
  if (context?.state !== 'running') return;
  try {
    const oscillator = context.createOscillator(),
      gain = context.createGain(),
      start = context.currentTime + delay;
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(from, start);
    oscillator.frequency.exponentialRampToValueAtTime(to, start + duration);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(volume, start + Math.min(0.08, duration / 4));
    gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(gain);
    gain.connect(context.destination);
    oscillator.onended = () => {
      oscillator.disconnect();
      gain.disconnect();
    };
    oscillator.start(start);
    oscillator.stop(start + duration + 0.02);
  } catch {
    /* Audio is decorative. */
  }
}

export function playStoneGrind(duration = 1) {
  tone('sawtooth', 52, 38, duration, 0.05);
  tone('triangle', 90, 60, duration * 0.9, 0.04, 0.05);
}

export function playMagicChime() {
  tone('sine', 660, 990, 0.35, 0.05);
  tone('sine', 990, 1480, 0.45, 0.035, 0.08);
}

// Maze feedback: a soft crumble per dug cell, a bright ping per glimmer (rising with the
// streak) and a short fanfare for the big find.
export function playDig() {
  tone('triangle', 140, 70, 0.09, 0.03);
}

export function playGlimmer(streak = 0) {
  const base = 880 * 2 ** (Math.min(streak, 7) / 12);
  tone('sine', base, base * 1.5, 0.18, 0.045);
  tone('triangle', base * 2, base * 2.5, 0.12, 0.02, 0.05);
}

export function playTreasure() {
  [523, 659, 784, 1047].forEach((f, i) => tone('sine', f, f * 1.01, 0.32, 0.05, i * 0.09));
  tone('triangle', 1568, 2093, 0.5, 0.03, 0.36);
}

export const gateSounds = {
  stone: playStoneGrind,
  magic: playMagicChime,
  dig: playDig,
  glimmer: playGlimmer,
  treasure: playTreasure,
};
