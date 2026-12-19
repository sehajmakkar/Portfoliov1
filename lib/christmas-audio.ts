// Christmas sounds, all made in the browser with Web Audio, so there are no
// files to license or download: a hand bell, sleigh bells, a glass chime, and
// a little music box that plays three old carols (all public domain).

import { getAudioContext, noiseBuffer } from "@/lib/audio";

// A hand bell: a few inharmonic partials, the way a struck bell rings, each
// dying away at its own rate.
export function playBell(volume = 0.09, freq = 1046.5) {
  const ac = getAudioContext();
  if (!ac) return;
  const t = ac.currentTime;
  const partials: [number, number, number][] = [
    // ratio, level, seconds to fade
    [0.5, 0.35, 2.2], // the hum
    [1, 1, 1.8],
    [1.19, 0.4, 1.2], // the minor third that makes it sound like a bell
    [1.5, 0.3, 0.9],
    [2, 0.45, 0.8],
    [2.76, 0.25, 0.5],
    [5.4, 0.12, 0.25],
  ];
  const out = ac.createGain();
  out.gain.value = volume;
  out.connect(ac.destination);
  for (const [ratio, level, fade] of partials) {
    const osc = ac.createOscillator();
    osc.type = "sine";
    osc.frequency.value = freq * ratio;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(level, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + fade + 0.05);
  }
}

// Sleigh bells: a shake is a cluster of tiny jingles, bright and metallic,
// a little ragged in time. Two shakes, the second softer.
export function playJingle(volume = 0.06, shakes = 2) {
  const ac = getAudioContext();
  if (!ac) return;
  const t0 = ac.currentTime;
  const noise = noiseBuffer(ac, 0.2);
  const out = ac.createGain();
  out.gain.value = volume;
  out.connect(ac.destination);
  const ping = (t: number, level: number) => {
    // the metal: two close, high partials beating against each other
    const f = 5200 + Math.random() * 2600;
    for (const r of [1, 1.47]) {
      const osc = ac.createOscillator();
      osc.type = "sine";
      osc.frequency.value = f * r;
      const g = ac.createGain();
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(level * (r === 1 ? 0.6 : 0.3), t + 0.002);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.09 + Math.random() * 0.08);
      osc.connect(g).connect(out);
      osc.start(t);
      osc.stop(t + 0.2);
    }
    // the rattle of the pellet inside
    const n = ac.createBufferSource();
    n.buffer = noise;
    const hp = ac.createBiquadFilter();
    hp.type = "highpass";
    hp.frequency.value = 6000;
    const ng = ac.createGain();
    ng.gain.setValueAtTime(level * 0.5, t);
    ng.gain.exponentialRampToValueAtTime(0.0001, t + 0.04);
    n.connect(hp).connect(ng).connect(out);
    n.start(t, Math.random() * 0.1, 0.06);
  };
  for (let s = 0; s < shakes; s++) {
    const start = t0 + s * 0.24;
    const level = s ? 0.6 : 1;
    for (let i = 0; i < 9; i++) ping(start + Math.random() * 0.12, level * (0.5 + Math.random() * 0.5));
  }
}

// A glass chime: a quick rising arpeggio, like frost forming.
export function playChime(volume = 0.05) {
  const notes = [76, 79, 83, 88]; // E5 G5 B5 E6
  notes.forEach((n, i) => setTimeout(() => tine(n + 12, volume * (1 - i * 0.12)), i * 70));
}

const hz = (midi: number) => 440 * Math.pow(2, (midi - 69) / 12);

// One tine of a music box: a pure note with a bright, short overtone and a
// tick where the pin plucks it.
function tine(midi: number, volume: number, when?: number, dest?: AudioNode) {
  const ac = getAudioContext();
  if (!ac) return;
  const t = when ?? ac.currentTime;
  const f = hz(midi);
  const out = dest ?? ac.destination;
  const voice = (ratio: number, level: number, fade: number, type: OscillatorType = "sine") => {
    const osc = ac.createOscillator();
    osc.type = type;
    osc.frequency.value = f * ratio;
    const g = ac.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(volume * level, t + 0.003);
    g.gain.exponentialRampToValueAtTime(0.0001, t + fade);
    osc.connect(g).connect(out);
    osc.start(t);
    osc.stop(t + fade + 0.05);
  };
  voice(1, 1, 1.5);
  voice(2, 0.18, 0.6);
  voice(4.2, 0.12, 0.18);
  voice(1, 0.06, 0.03, "triangle");
}

// ---------------------------------------------------------------------------
// The music box. Notes are [midi, beats]; 0 is a rest.

type Song = { title: string; bpm: number; notes: [number, number][] };

const JB_A: [number, number][] = [
  [64, 1], [64, 1], [64, 2],
  [64, 1], [64, 1], [64, 2],
  [64, 1], [67, 1], [60, 1.5], [62, 0.5],
  [64, 4],
  [65, 1], [65, 1], [65, 1.5], [65, 0.5],
  [65, 1], [64, 1], [64, 1], [64, 0.5], [64, 0.5],
];

const SONGS: Song[] = [
  {
    title: "Jingle Bells",
    bpm: 150,
    notes: [
      ...JB_A,
      [64, 1], [62, 1], [62, 1], [64, 1],
      [62, 2], [67, 2],
      ...JB_A,
      [67, 1], [67, 1], [65, 1], [62, 1],
      [60, 4],
    ],
  },
  {
    title: "We Wish You a Merry Christmas",
    bpm: 160,
    notes: [
      [67, 1],
      [72, 1], [72, 0.5], [74, 0.5], [72, 0.5], [71, 0.5],
      [69, 1], [69, 1], [69, 1],
      [74, 1], [74, 0.5], [76, 0.5], [74, 0.5], [72, 0.5],
      [71, 1], [67, 1], [67, 1],
      [76, 1], [76, 0.5], [77, 0.5], [76, 0.5], [74, 0.5],
      [72, 1], [69, 1], [67, 0.5], [67, 0.5],
      [69, 1], [74, 1], [71, 1],
      [72, 3],
    ],
  },
  {
    title: "Deck the Halls",
    bpm: 138,
    notes: [
      [67, 1.5], [65, 0.5], [64, 1], [62, 1],
      [60, 1], [62, 1], [64, 1], [60, 1],
      [62, 0.5], [64, 0.5], [65, 0.5], [62, 0.5], [64, 1.5], [62, 0.5],
      [60, 1], [59, 1], [60, 2],
      [62, 1.5], [64, 0.5], [65, 1], [62, 1],
      [64, 1.5], [65, 0.5], [67, 1], [62, 1],
      [64, 0.5], [66, 0.5], [67, 1], [69, 0.5], [71, 0.5], [72, 1],
      [71, 1], [69, 1], [67, 2],
      [67, 1.5], [65, 0.5], [64, 1], [62, 1],
      [60, 1], [62, 1], [64, 1], [60, 1],
      [69, 0.5], [69, 0.5], [69, 0.5], [69, 0.5], [67, 1.5], [65, 0.5],
      [64, 1], [62, 1], [60, 2],
    ],
  },
];

type Listener = (state: { playing: boolean; title: string | null; note: number }) => void;

/**
 * One music box for the whole site, so the tree on the desk, the radio and
 * the footer all switch the same tune. It plays the three carols in turn,
 * with a short pause between, until switched off. It never starts by itself.
 */
class MusicBox {
  playing = false;
  title: string | null = null;
  /** Counts up with every note, for things that blink in time. */
  note = 0;
  private song = 0;
  private index = 0;
  private nextAt = 0;
  private timer = 0;
  private bus: GainNode | null = null;
  private listeners = new Set<Listener>();

  subscribe(fn: Listener) {
    this.listeners.add(fn);
    fn(this.state());
    return () => void this.listeners.delete(fn);
  }

  private state() {
    return { playing: this.playing, title: this.title, note: this.note };
  }

  private emit() {
    const s = this.state();
    this.listeners.forEach((fn) => fn(s));
  }

  toggle() {
    if (this.playing) this.stop();
    else this.start();
  }

  start() {
    const ac = getAudioContext();
    if (!ac || this.playing) return;
    // a soft room for it to ring in: a short feedback echo, low in the mix
    const bus = ac.createGain();
    bus.gain.value = 1;
    const delay = ac.createDelay(1);
    delay.delayTime.value = 0.23;
    const fb = ac.createGain();
    fb.gain.value = 0.28;
    const lp = ac.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = 3200;
    const wet = ac.createGain();
    wet.gain.value = 0.35;
    bus.connect(ac.destination);
    bus.connect(delay);
    delay.connect(lp).connect(fb).connect(delay);
    lp.connect(wet).connect(ac.destination);
    this.bus = bus;
    this.playing = true;
    this.index = 0;
    this.nextAt = ac.currentTime + 0.1;
    this.title = SONGS[this.song].title;
    this.emit();
    this.schedule();
  }

  stop() {
    if (!this.playing) return;
    this.playing = false;
    window.clearTimeout(this.timer);
    const ac = getAudioContext();
    const bus = this.bus;
    this.bus = null;
    if (ac && bus) {
      bus.gain.setTargetAtTime(0, ac.currentTime, 0.08);
      setTimeout(() => bus.disconnect(), 600);
    }
    this.title = null;
    this.emit();
  }

  // look ahead a little and book the notes on the audio clock, so the tune
  // keeps time even when the tab is busy
  private schedule = () => {
    const ac = getAudioContext();
    if (!ac || !this.playing || !this.bus) return;
    while (this.nextAt < ac.currentTime + 0.25) {
      const song = SONGS[this.song];
      const beat = 60 / song.bpm;
      if (this.index >= song.notes.length) {
        // the next carol, after a breath
        this.song = (this.song + 1) % SONGS.length;
        this.index = 0;
        this.nextAt += beat * 2;
        const title = SONGS[this.song].title;
        setTimeout(() => {
          if (!this.playing) return;
          this.title = title;
          this.emit();
        }, Math.max(0, (this.nextAt - ac.currentTime) * 1000));
        continue;
      }
      const [midi, beats] = song.notes[this.index++];
      if (midi) {
        const at = this.nextAt;
        tine(midi + 12, 0.07, at, this.bus);
        // a low note under the first of each bar-ish, like a box's bass comb
        if (this.index % 4 === 1) tine(midi - 12, 0.035, at, this.bus);
        setTimeout(() => {
          if (!this.playing) return;
          this.note++;
          this.emit();
        }, Math.max(0, (at - ac.currentTime) * 1000));
      }
      this.nextAt += beats * beat;
    }
    this.timer = window.setTimeout(this.schedule, 90);
  };
}

let box: MusicBox | null = null;
export function musicBox() {
  if (!box) box = new MusicBox();
  return box;
}
