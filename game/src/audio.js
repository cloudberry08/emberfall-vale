// Procedural sound, made with the Web Audio API — no audio files, no
// network, just short synthesized chirps for pickups, thuds and bites.
export function createSoundBank() {
  return { context: null, muted: false, enabled: false };
}

export function enableSound(bank) {
  if (bank.enabled) return;
  try {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    if (!AudioContext) return;
    bank.context = new AudioContext();
    bank.enabled = true;
  } catch {
    bank.enabled = false;
  }
}

function playTone(bank, frequency, duration, type, volume, slideTo) {
  if (!bank.enabled || bank.muted || !bank.context) return;
  try {
    const ctx = bank.context;
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.setValueAtTime(frequency, ctx.currentTime);
    if (slideTo) oscillator.frequency.exponentialRampToValueAtTime(slideTo, ctx.currentTime + duration);
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  } catch {
    // Sound is garnish; a failure here must never break the game.
  }
}

export function playPickupSound(bank, kind) {
  if (kind === 'wood') playTone(bank, 220, 0.12, 'triangle', 0.09, 330);
  else if (kind === 'stone') playTone(bank, 160, 0.1, 'square', 0.05, 120);
  else playTone(bank, 520, 0.14, 'sine', 0.08, 780);
}

export function playBuildSound(bank) {
  playTone(bank, 180, 0.18, 'triangle', 0.1, 90);
  setTimeout(() => playTone(bank, 260, 0.14, 'triangle', 0.08, 130), 90);
}

export function playBiteSound(bank) {
  playTone(bank, 140, 0.25, 'sawtooth', 0.1, 60);
}

export function playWolfHowl(bank) {
  playTone(bank, 620, 0.9, 'sine', 0.045, 380);
}

export function toggleMute(bank) {
  bank.muted = !bank.muted;
  return bank.muted;
}
