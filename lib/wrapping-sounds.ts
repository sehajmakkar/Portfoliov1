// Paper and ribbon sounds for the Christmas present, made with Web Audio
// (no files). They only ever play from a click, tap or drag.

import { getAudioContext, noiseBuffer } from "./audio";

let noise: AudioBuffer | null = null;

function burst(
  seconds: number,
  { freq = 3000, q = 0.8, sweepTo, volume = 0.06, crackle = 8, highpass = 600 }: {
    freq?: number;
    q?: number;
    sweepTo?: number;
    volume?: number;
    crackle?: number;
    highpass?: number;
  },
) {
  const ac = getAudioContext();
  if (!ac) return;
  if (!noise) noise = noiseBuffer(ac, 1.5);
  const t = ac.currentTime;
  const src = ac.createBufferSource();
  src.buffer = noise;
  const hp = ac.createBiquadFilter();
  hp.type = "highpass";
  hp.frequency.value = highpass;
  const bp = ac.createBiquadFilter();
  bp.type = "bandpass";
  bp.frequency.setValueAtTime(freq, t);
  if (sweepTo) bp.frequency.exponentialRampToValueAtTime(sweepTo, t + seconds);
  bp.Q.value = q;
  const g = ac.createGain();
  g.gain.setValueAtTime(0.0001, t);
  // paper doesn't hiss, it crackles: a run of uneven little peaks
  for (let i = 0; i < crackle; i++) {
    const at = t + (seconds * i) / crackle + Math.random() * (seconds / crackle) * 0.5;
    const peak = volume * (0.35 + Math.random() * 0.65) * (1 - (i / crackle) * 0.5);
    g.gain.linearRampToValueAtTime(peak, at + 0.004);
    g.gain.linearRampToValueAtTime(volume * 0.08, at + 0.02 + Math.random() * 0.02);
  }
  g.gain.linearRampToValueAtTime(0.0001, t + seconds);
  src.connect(hp).connect(bp).connect(g).connect(ac.destination);
  src.start(t, Math.random() * 0.5);
  src.stop(t + seconds + 0.05);
}

/** Paper being handled: the box picked up, the bow tugged. */
export function playRustle() {
  burst(0.22, { freq: 2600, q: 0.6, volume: 0.035, crackle: 6 });
}

/** The wrapping torn open. */
export function playRip() {
  burst(0.42, { freq: 900, sweepTo: 4200, q: 1.1, volume: 0.09, crackle: 14, highpass: 400 });
}

/** A soft two-note "ta-da" when the year comes out of the box. */
export function playReveal() {
  const ac = getAudioContext();
  if (!ac) return;
  const t = ac.currentTime + 0.05;
  [
    [783.99, 0],
    [1174.66, 0.11],
  ].forEach(([f, d]) => {
    for (const [mult, vol] of [
      [1, 0.045],
      [2.01, 0.012],
    ]) {
      const o = ac.createOscillator();
      const g = ac.createGain();
      o.type = "sine";
      o.frequency.value = f * mult;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(vol, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 1.3);
      o.connect(g).connect(ac.destination);
      o.start(t + d);
      o.stop(t + d + 1.4);
    }
  });
}

/** A card flicked on to the next one. */
export function playFlick() {
  burst(0.06, { freq: 4200, q: 1.4, volume: 0.025, crackle: 2, highpass: 1500 });
}
