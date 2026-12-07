// Tiny synthesised sounds via WebAudio: a kick thump, a pass tick and a
// referee whistle. No audio files, no network. Silent until the player
// first interacts, as browsers require.

let ctx = null;

/** Create (or reuse) the audio context after a user gesture. */
export function ensureAudio() {
  if (ctx) {
    // Browsers start suspended; resume on the gesture that created it.
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    return ctx;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  } catch {
    ctx = null;
  }
  return ctx;
}

/** One short oscillator blip. */
function blip(freq, dur, type, gain) {
  const ac = ensureAudio();
  if (!ac) return;
  const osc = ac.createOscillator();
  const g = ac.createGain();
  osc.type = type;
  osc.frequency.value = freq;
  g.gain.setValueAtTime(gain, ac.currentTime);
  g.gain.exponentialRampToValueAtTime(0.001, ac.currentTime + dur);
  osc.connect(g);
  g.connect(ac.destination);
  osc.start();
  osc.stop(ac.currentTime + dur);
}

export function playKick() {
  blip(140, 0.09, 'sine', 0.25);
}

export function playPass() {
  blip(660, 0.06, 'triangle', 0.12);
}

/** Two-tone referee whistle for kick-off and full time. */
export function playWhistle(long = false) {
  blip(2350, long ? 0.55 : 0.22, 'square', 0.08);
  setTimeout(() => blip(2350, long ? 0.55 : 0.22, 'square', 0.08), long ? 600 : 260);
}

/** A rising cheer swell on a goal: three quick notes, crowd-style. */
export function playGoalCheer() {
  blip(523, 0.16, 'triangle', 0.14);
  setTimeout(() => blip(659, 0.16, 'triangle', 0.14), 140);
  setTimeout(() => blip(784, 0.3, 'triangle', 0.18), 280);
}
