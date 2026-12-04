// WebAudio blips, synthesized on the spot: no sound files, no network. The context is
// created on the first user gesture (browsers forbid it before then) and every call is
// guarded, so a headless run without audio never throws.

let audioContext = null;
let muted = false;

/** True while sound is silenced. */
export function isMuted() {
  return muted;
}

/** Toggle the mute; returns the new state. */
export function toggleMute() {
  muted = !muted;
  return muted;
}

/** Create (or reuse) the audio context; call from a user gesture. */
export function ensureAudio() {
  if (audioContext) {
    if (audioContext.state === 'suspended') audioContext.resume().catch(() => {});
    return audioContext;
  }
  try {
    const Ctor = window.AudioContext || window.webkitAudioContext;
    if (!Ctor) return null;
    audioContext = new Ctor();
  } catch {
    audioContext = null;
  }
  return audioContext;
}

/** One short oscillator blip: `frequency` in Hz, `duration` in seconds, `type` a wave. */
export function blip(frequency, duration, type, volume) {
  if (muted) return;
  const ctx = ensureAudio();
  if (!ctx) return;
  try {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    oscillator.type = type || 'sine';
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(volume || 0.08, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + duration);
    oscillator.connect(gain);
    gain.connect(ctx.destination);
    oscillator.start();
    oscillator.stop(ctx.currentTime + duration);
  } catch {
    // Audio is decoration; a failure here must never break the game.
  }
}

/** A two-note chime for a completed scan. */
export function scanChime() {
  blip(660, 0.18, 'sine', 0.09);
  window.setTimeout(() => blip(990, 0.3, 'sine', 0.09), 120);
}

/** A low thud for an asteroid strike. */
export function thud() {
  blip(90, 0.25, 'triangle', 0.16);
}

/** A soft tick while the scan ring runs. */
export function scanTick() {
  blip(440, 0.06, 'square', 0.03);
}

/** A rising arpeggio for the victory screen. */
export function winFanfare() {
  [523, 659, 784, 1047].forEach((frequency, i) => {
    window.setTimeout(() => blip(frequency, 0.35, 'sine', 0.1), i * 140);
  });
}

/** A falling tone for the loss screen. */
export function loseTone() {
  blip(220, 0.5, 'sawtooth', 0.08);
  window.setTimeout(() => blip(147, 0.7, 'sawtooth', 0.08), 200);
}
