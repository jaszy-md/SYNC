import { gameplayAudio } from '../../../core/audio.js';

export function playWoodImpact() {
  const context = gameplayAudio.context;
  if (context?.state !== 'running') return;
  try {
    const tone = context.createOscillator(),
      gain = context.createGain();
    tone.type = 'triangle';
    tone.frequency.setValueAtTime(190, context.currentTime);
    tone.frequency.exponentialRampToValueAtTime(65, context.currentTime + 0.065);
    gain.gain.setValueAtTime(0.11, context.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, context.currentTime + 0.085);
    tone.connect(gain);
    gain.connect(context.destination);
    tone.onended = () => {
      tone.disconnect();
      gain.disconnect();
    };
    tone.start();
    tone.stop(context.currentTime + 0.09);
  } catch {
    /* Optional audio must not affect a valid hammer hit. */
  }
}
