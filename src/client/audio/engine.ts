// Procedural WebAudio engine for HANUMAN: THE LEAP. No audio files, no fetches.
// Everything (SFX, raga score, tabla, reverb impulse) is synthesized.

export type SfxName =
  | 'leap'
  | 'land'
  | 'bigLand'
  | 'mote'
  | 'fall'
  | 'respawn'
  | 'grow'
  | 'shrink'
  | 'break'
  | 'shrine'
  | 'finish'
  | 'strikeWarn'
  | 'strike'
  | 'drain'
  | 'fill'
  | 'thunder'
  | 'knock'
  | 'crumble'
  | 'tap'
  | 'awaken'
  | 'boon'
  | 'flicker'
  | 'sealDull'
  | 'medal'
  | 'whoosh';

export type Mood =
  'dawn' | 'tension' | 'boss' | 'quiet' | 'rise' | 'triumph' | 'night';

export interface AudioApi {
  unlock(): void;
  play(name: SfxName, opts?: { pan?: number; vol?: number }): void;
  music(mood: Mood | null): void;
  setMuted(m: boolean): void;
  isMuted(): boolean;
  setIntensity(x: number): void;
  /** a short low-pass "ringing ears" on the whole mix (Hanuman is struck) */
  muffle(sec: number): void;
}

export type Ctx = AudioContext | OfflineAudioContext;
export type CtxFactory = () => Ctx | null;

const MUTE_KEY = 'hl.muted';
const MAX_VOICES = 90;
const FADE = 1.5;
const LOOKAHEAD = 0.25;
const TICK_MS = 60;
const FLOOR = 0.0001;

function mulberry32(seed: number): () => number {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const clamp = (x: number, lo: number, hi: number): number =>
  Math.min(hi, Math.max(lo, x));

function hasSuspend(c: Ctx): c is AudioContext {
  return typeof AudioContext !== 'undefined' && c instanceof AudioContext;
}

// ---------------------------------------------------------------- scales
const BHAIRAV = [0, 1, 4, 5, 7, 8, 11]; // D Eb F# G A Bb C#
const TODI = [0, 1, 3, 6, 7, 8, 11];
const BILAWAL = [0, 2, 4, 5, 7, 9, 11];
const NIGHT_PENT = [0, 3, 5, 7, 10];

type Partial3 = ReadonlyArray<readonly [number, number, number]>; // ratio, amp, decay multiplier
const TANPURA_BELL: Partial3 = [
  [1, 0.55, 1],
  [2, 0.3, 0.8],
  [3, 0.2, 0.6],
  [4.01, 0.12, 0.45],
  [5.02, 0.07, 0.3],
];
const TEMPLE_BELL: Partial3 = [
  [1, 0.5, 1],
  [2.0, 0.3, 0.8],
  [2.76, 0.32, 0.7],
  [4.07, 0.2, 0.5],
  [5.4, 0.15, 0.4],
  [6.8, 0.09, 0.3],
  [8.93, 0.05, 0.2],
];

// ---------------------------------------------------------------- mood config
interface MoodCfg {
  root: number;
  scale: number[];
  bpm: number; // beats per minute; scheduler runs in half-beat steps
  drone: number;
  lead: number;
  leadMul: number;
  perc: 'none' | 'tabla' | 'dhol';
  tier: number; // base percussion tier 0..2
  bells: number;
  pad: 'none' | 'rise' | 'warm' | 'night';
  crickets: boolean;
  gap: [number, number]; // rest steps between flute phrases
  seed: number;
  brightness: number; // lowpass base cutoff
}

const MOODS: Record<Mood, MoodCfg> = {
  dawn: {
    root: 146.83,
    scale: BHAIRAV,
    bpm: 84,
    drone: 0.16,
    lead: 0.2,
    leadMul: 2,
    perc: 'tabla',
    tier: 0,
    bells: 0,
    pad: 'none',
    crickets: false,
    gap: [2, 6],
    seed: 1101,
    brightness: 2600,
  },
  tension: {
    root: 73.42,
    scale: TODI,
    bpm: 112,
    drone: 0.24,
    lead: 0.1,
    leadMul: 4,
    perc: 'dhol',
    tier: 1,
    bells: 0,
    pad: 'none',
    crickets: false,
    gap: [8, 16],
    seed: 2202,
    brightness: 2200,
  },
  boss: {
    root: 73.42,
    scale: TODI,
    bpm: 138,
    drone: 0.26,
    lead: 0.09,
    leadMul: 4,
    perc: 'dhol',
    tier: 2,
    bells: 0,
    pad: 'none',
    crickets: false,
    gap: [6, 12],
    seed: 3303,
    brightness: 2600,
  },
  quiet: {
    root: 146.83,
    scale: BHAIRAV,
    bpm: 56,
    drone: 0.05,
    lead: 0.2,
    leadMul: 2,
    perc: 'none',
    tier: 0,
    bells: 0,
    pad: 'none',
    crickets: false,
    gap: [14, 26],
    seed: 4404,
    brightness: 1800,
  },
  rise: {
    root: 146.83,
    scale: BHAIRAV,
    bpm: 92,
    drone: 0.16,
    lead: 0.17,
    leadMul: 4,
    perc: 'tabla',
    tier: 1,
    bells: 0.3,
    pad: 'rise',
    crickets: false,
    gap: [1, 4],
    seed: 5505,
    brightness: 3800,
  },
  triumph: {
    root: 146.83,
    scale: BILAWAL,
    bpm: 116,
    drone: 0.14,
    lead: 0.2,
    leadMul: 4,
    perc: 'tabla',
    tier: 1,
    bells: 0.5,
    pad: 'warm',
    crickets: false,
    gap: [1, 3],
    seed: 6606,
    brightness: 4500,
  },
  night: {
    root: 110,
    scale: NIGHT_PENT,
    bpm: 48,
    drone: 0.1,
    lead: 0,
    leadMul: 2,
    perc: 'none',
    tier: 0,
    bells: 0,
    pad: 'night',
    crickets: true,
    gap: [8, 8],
    seed: 7707,
    brightness: 1800,
  },
};

const THEKA = [
  'dha',
  'dhin',
  'dhin',
  'dha',
  'dha',
  'dhin',
  'dhin',
  'dha',
  'dha',
  'tin',
  'tin',
  'ta',
  'ta',
  'dhin',
  'dhin',
  'dha',
];
const DHOL_TENSION = 'B..sB.s.';
const DHOL_BOSS = 'BsB.BbsB';

interface Note {
  at: number;
  deg: number;
  len: number;
}

interface Bus {
  mood: Mood;
  cfg: MoodCfg;
  gain: GainNode;
  lp: BiquadFilterNode;
  vib: GainNode;
  srcs: AudioScheduledSourceNode[];
  rng: () => number;
  queue: Note[];
  nextPhrase: number;
  deg: number;
  lastF: number;
  startT: number;
}

interface Graph {
  master: GainNode;
  duck: BiquadFilterNode;
  sfx: GainNode;
  music: GainNode;
  noise: AudioBuffer;
  tanpura: PeriodicWave;
}

interface ToneOpts {
  type?: OscillatorType;
  f0: number;
  f1?: number;
  t: number;
  a?: number;
  d: number;
  vol: number;
  out: AudioNode;
  detune?: number;
  lp?: [number, number];
  trem?: [number, number];
  wave?: PeriodicWave;
  vib?: AudioNode;
}

interface NoiseOpts {
  t: number;
  d: number;
  vol: number;
  out: AudioNode;
  type: BiquadFilterType;
  f0: number;
  f1?: number;
  q?: number;
  a?: number;
}

export class AudioEngine {
  private ctx: Ctx | null = null;
  private g: Graph | null = null;
  private muted = false;
  private unlocked = false;
  private hidden = false;
  private voices = 0;
  private intensity = 0;
  private wanted: Mood | null = null;
  private cur: Bus | null = null;
  private timer: ReturnType<typeof setTimeout> | null = null;
  private nextT = 0;
  private stepN = 0;
  private moteN = 0;
  private lastMote = -10;
  private lastPlay = new Map<SfxName, number>();

  constructor(private readonly factory: CtxFactory) {
    try {
      this.muted = globalThis.localStorage?.getItem(MUTE_KEY) === '1';
    } catch {
      /* storage unavailable */
    }
    try {
      if (typeof document !== 'undefined') {
        this.hidden = document.hidden;
        document.addEventListener('visibilitychange', this.onVisibility);
      }
    } catch {
      /* no DOM */
    }
  }

  // ------------------------------------------------------------ public API
  unlock(): void {
    try {
      if (!this.ctx) {
        const c = this.factory();
        if (!c) return;
        this.ctx = c;
        this.g = this.build(c);
      }
      this.unlocked = true;
      this.applyMaster();
      if (hasSuspend(this.ctx) && !this.hidden)
        void this.ctx.resume().catch(() => undefined);
      if (this.wanted && !this.cur) this.startMood(this.wanted);
    } catch {
      /* never throw */
    }
  }

  play(name: SfxName, opts?: { pan?: number; vol?: number }): void {
    try {
      const c = this.ctx;
      const g = this.g;
      if (!c || !g || !this.unlocked || this.muted || this.hidden) return;
      const now = c.currentTime;
      const last = this.lastPlay.get(name) ?? -1;
      if (now - last < 0.03 && now >= last) return;
      this.lastPlay.set(name, now);
      const out = c.createGain();
      out.gain.value = clamp(opts?.vol ?? 1, 0, 2);
      let tail: AudioNode = out;
      if (opts?.pan !== undefined) {
        const p = c.createStereoPanner();
        p.pan.value = clamp(opts.pan, -1, 1);
        out.connect(p);
        tail = p;
      }
      tail.connect(g.sfx);
      const dur = this.renderSfx(name, now + 0.005, out);
      setTimeout(
        () => {
          try {
            out.disconnect();
            if (tail !== out) tail.disconnect();
          } catch {
            /* already gone */
          }
        },
        (dur + 0.6) * 1000
      );
    } catch {
      /* never throw */
    }
  }

  music(mood: Mood | null): void {
    try {
      this.wanted = mood;
      if (!this.ctx || !this.unlocked) return;
      if (mood === null) {
        this.stopMood(true);
        return;
      }
      if (this.cur?.mood === mood) return;
      this.startMood(mood);
    } catch {
      /* never throw */
    }
  }

  setMuted(m: boolean): void {
    this.muted = m;
    try {
      globalThis.localStorage?.setItem(MUTE_KEY, m ? '1' : '0');
    } catch {
      /* storage unavailable */
    }
    try {
      this.applyMaster();
    } catch {
      /* never throw */
    }
  }

  isMuted(): boolean {
    return this.muted || !this.unlocked;
  }

  setIntensity(x: number): void {
    this.intensity = clamp(Number.isFinite(x) ? x : 0, 0, 1);
    try {
      const b = this.cur;
      if (b && this.ctx) {
        b.lp.frequency.setTargetAtTime(
          b.cfg.brightness + this.intensity * 7000,
          this.ctx.currentTime,
          0.5
        );
      }
    } catch {
      /* never throw */
    }
  }

  muffle(sec: number): void {
    try {
      const c = this.ctx;
      const g = this.g;
      if (!c || !g || !this.unlocked) return;
      const now = c.currentTime;
      const f = g.duck.frequency;
      f.cancelScheduledValues(now);
      f.setValueAtTime(650, now);
      f.setValueAtTime(650, now + Math.max(0.02, sec * 0.35));
      f.exponentialRampToValueAtTime(20000, now + Math.max(0.05, sec));
    } catch {
      /* never throw */
    }
  }

  // ------------------------------------------------------------ graph
  private build(c: Ctx): Graph {
    const master = c.createGain();
    master.gain.value = this.muted ? 0 : 0.85;
    const comp = c.createDynamicsCompressor();
    comp.threshold.value = -16;
    comp.knee.value = 12;
    comp.ratio.value = 5;
    comp.attack.value = 0.005;
    comp.release.value = 0.25;
    const limit = c.createDynamicsCompressor();
    limit.threshold.value = -3;
    limit.knee.value = 0;
    limit.ratio.value = 20;
    limit.attack.value = 0.001;
    limit.release.value = 0.1;
    // the whole mix runs through a wide-open low-pass that muffle() closes for a moment
    const duck = c.createBiquadFilter();
    duck.type = 'lowpass';
    duck.frequency.value = 20000;
    duck.Q.value = 0.7;
    master.connect(duck);
    duck.connect(comp);
    comp.connect(limit);
    limit.connect(c.destination);

    const sfx = c.createGain();
    sfx.gain.value = 0.9;
    const music = c.createGain();
    music.gain.value = 0.6;

    // generated impulse response: dulled decaying noise, 2.2 s
    const sr = c.sampleRate;
    const len = Math.floor(sr * 2.2);
    const ir = c.createBuffer(2, len, sr);
    const rr = mulberry32(99);
    for (let ch = 0; ch < 2; ch++) {
      const d = ir.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const n = (rr() * 2 - 1) * Math.pow(1 - i / len, 3);
        lp += (n - lp) * 0.3;
        d[i] = lp * 1.6;
      }
    }
    const conv = c.createConvolver();
    conv.buffer = ir;
    const wetS = c.createGain();
    wetS.gain.value = 0.14;
    const wetM = c.createGain();
    wetM.gain.value = 0.3;
    sfx.connect(master);
    sfx.connect(wetS);
    music.connect(master);
    music.connect(wetM);
    wetS.connect(conv);
    wetM.connect(conv);
    conv.connect(master);

    const noise = c.createBuffer(1, sr * 2, sr);
    const nd = noise.getChannelData(0);
    const nr = mulberry32(7);
    for (let i = 0; i < nd.length; i++) nd[i] = nr() * 2 - 1;

    const imag = new Float32Array([
      0, 1, 0.75, 0.55, 0.4, 0.3, 0.2, 0.14, 0.1, 0.07,
    ]);
    const tanpura = c.createPeriodicWave(new Float32Array(imag.length), imag);
    return { master, duck, sfx, music, noise, tanpura };
  }

  private applyMaster(): void {
    const c = this.ctx;
    const g = this.g;
    if (!c || !g) return;
    g.master.gain.setTargetAtTime(this.muted ? 0 : 0.85, c.currentTime, 0.05);
  }

  private onVisibility = (): void => {
    try {
      this.hidden = document.hidden;
      const c = this.ctx;
      if (!c || !hasSuspend(c)) return;
      if (this.hidden) void c.suspend().catch(() => undefined);
      else if (this.unlocked) void c.resume().catch(() => undefined);
    } catch {
      /* never throw */
    }
  };

  // ------------------------------------------------------------ primitives
  private track<T extends AudioScheduledSourceNode>(
    n: T,
    start: number,
    stop?: number
  ): T {
    this.voices++;
    n.onended = () => {
      this.voices--;
      try {
        n.disconnect();
      } catch {
        /* ok */
      }
    };
    n.start(start);
    if (stop !== undefined) n.stop(stop);
    return n;
  }

  private tone(o: ToneOpts): OscillatorNode | null {
    const c = this.ctx;
    if (!c || this.voices >= MAX_VOICES) return null;
    const a = o.a ?? 0.003;
    const end = o.t + a + o.d;
    const osc = c.createOscillator();
    if (o.wave) osc.setPeriodicWave(o.wave);
    else osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1 !== undefined)
      osc.frequency.exponentialRampToValueAtTime(o.f1, end);
    if (o.detune) osc.detune.value = o.detune;
    const env = c.createGain();
    env.gain.setValueAtTime(FLOOR, o.t);
    env.gain.exponentialRampToValueAtTime(o.vol, o.t + a);
    env.gain.exponentialRampToValueAtTime(FLOOR, end);
    let node: AudioNode = osc;
    if (o.lp) {
      const f = c.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.setValueAtTime(o.lp[0], o.t);
      f.frequency.exponentialRampToValueAtTime(o.lp[1], end);
      osc.connect(f);
      node = f;
    }
    node.connect(env);
    env.connect(o.out);
    if (o.vib) o.vib.connect(osc.detune);
    if (o.trem && this.voices < MAX_VOICES - 1) {
      const lfo = c.createOscillator();
      lfo.frequency.value = o.trem[0];
      const depth = c.createGain();
      depth.gain.value = o.trem[1];
      lfo.connect(depth);
      depth.connect(env.gain);
      this.track(lfo, o.t, end + 0.05);
    }
    return this.track(osc, o.t, end + 0.05);
  }

  private noise(o: NoiseOpts): void {
    const c = this.ctx;
    const g = this.g;
    if (!c || !g || this.voices >= MAX_VOICES) return;
    const a = o.a ?? 0.003;
    const end = o.t + a + o.d;
    const src = c.createBufferSource();
    src.buffer = g.noise;
    src.loop = true;
    const f = c.createBiquadFilter();
    f.type = o.type;
    f.Q.value = o.q ?? 0.8;
    f.frequency.setValueAtTime(o.f0, o.t);
    if (o.f1 !== undefined) f.frequency.exponentialRampToValueAtTime(o.f1, end);
    const env = c.createGain();
    env.gain.setValueAtTime(FLOOR, o.t);
    env.gain.exponentialRampToValueAtTime(o.vol, o.t + a);
    env.gain.exponentialRampToValueAtTime(FLOOR, end);
    src.connect(f);
    f.connect(env);
    env.connect(o.out);
    src.loopStart = 0;
    this.voices++;
    src.onended = () => {
      this.voices--;
      try {
        src.disconnect();
      } catch {
        /* ok */
      }
    };
    src.start(o.t, Math.random() * 1.5);
    src.stop(end + 0.05);
  }

  private bell(
    f: number,
    t: number,
    vol: number,
    out: AudioNode,
    decay: number,
    parts: Partial3,
    attack = 0.003
  ): void {
    for (const [ratio, amp, dm] of parts) {
      this.tone({
        f0: f * ratio,
        t,
        a: attack,
        d: decay * dm,
        vol: vol * amp,
        out,
      });
    }
  }

  // ------------------------------------------------------------ SFX
  private renderSfx(name: SfxName, t: number, o: AudioNode): number {
    const r = Math.random;
    switch (name) {
      case 'leap': {
        const k = Math.pow(2, (r() * 80 - 40) / 1200);
        this.tone({
          f0: 300 * k,
          f1: 600 * k,
          t,
          a: 0.008,
          d: 0.08,
          vol: 0.7,
          out: o,
        });
        this.tone({
          type: 'triangle',
          f0: 600 * k,
          f1: 1200 * k,
          t,
          a: 0.008,
          d: 0.08,
          vol: 0.05,
          out: o,
        });
        return 0.15;
      }
      case 'land':
        this.noise({
          t,
          d: 0.07,
          vol: 0.8,
          out: o,
          type: 'bandpass',
          f0: 700,
          q: 1.2,
        });
        this.tone({ f0: 190, f1: 110, t, d: 0.06, vol: 0.6, out: o });
        this.tone({ f0: 420, t, d: 0.04, vol: 0.12, out: o });
        return 0.2;
      case 'bigLand':
        this.noise({
          t,
          d: 0.15,
          vol: 0.7,
          out: o,
          type: 'bandpass',
          f0: 400,
          q: 1,
        });
        this.tone({ f0: 120, f1: 50, t, d: 0.25, vol: 0.6, out: o });
        this.tone({ f0: 260, f1: 150, t, d: 0.08, vol: 0.3, out: o });
        return 0.5;
      case 'mote': {
        if (t - this.lastMote > 2) this.moteN = 0;
        this.lastMote = t;
        const n = this.moteN % 14;
        this.moteN++;
        const semi = (BHAIRAV[n % 7] ?? 0) + 12 * Math.floor(n / 7);
        this.bell(
          587.33 * Math.pow(2, semi / 12),
          t,
          0.3,
          o,
          1.1,
          TANPURA_BELL
        );
        return 1.6;
      }
      case 'fall':
        this.tone({ f0: 150, f1: 55, t, a: 0.008, d: 0.55, vol: 0.55, out: o });
        this.noise({ t, d: 0.1, vol: 0.25, out: o, type: 'lowpass', f0: 300 });
        return 0.8;
      case 'respawn':
        for (const f of [392, 587.3])
          this.tone({ f0: f, t, a: 0.35, d: 1.2, vol: 0.15, out: o });
        this.bell(392, t + 0.3, 0.15, o, 1.5, TANPURA_BELL);
        return 2;
      case 'grow':
        this.tone({
          type: 'sawtooth',
          f0: 110,
          f1: 220,
          t,
          a: 0.25,
          d: 1.0,
          vol: 0.2,
          out: o,
          lp: [300, 3000],
        });
        this.tone({ f0: 55, f1: 110, t, a: 0.25, d: 1.0, vol: 0.25, out: o });
        for (const f of [880, 1320, 1760, 2640]) {
          this.tone({
            f0: f,
            t,
            a: 0.4,
            d: 1.1,
            vol: 0.035,
            out: o,
            detune: r() * 12 - 6,
            trem: [8 + r() * 3, 0.02],
          });
        }
        return 1.8;
      case 'shrink':
        [1568, 1318.5, 1046.5, 784, 659.3, 523.3].forEach((f, i) => {
          this.tone({ f0: f, t: t + i * 0.075, d: 0.35, vol: 0.12, out: o });
          this.tone({
            f0: f * 2.7,
            t: t + i * 0.075,
            d: 0.15,
            vol: 0.04,
            out: o,
          });
        });
        return 1;
      case 'break':
        for (let i = 0; i < 5; i++) {
          const tt = t + i * 0.012 + r() * 0.01;
          this.noise({
            t: tt,
            d: 0.05 + r() * 0.05,
            vol: 0.35,
            out: o,
            type: 'highpass',
            f0: 1200,
            a: 0.001,
          });
        }
        this.noise({ t, d: 0.1, vol: 0.3, out: o, type: 'bandpass', f0: 3000 });
        this.tone({
          type: 'square',
          f0: 90,
          f1: 60,
          t,
          d: 0.05,
          vol: 0.12,
          out: o,
        });
        return 0.3;
      case 'shrine':
        this.bell(293.66, t, 0.4, o, 4, TEMPLE_BELL);
        this.noise({
          t,
          d: 0.02,
          vol: 0.2,
          out: o,
          type: 'bandpass',
          f0: 3000,
        });
        return 5;
      case 'finish':
        this.tone({
          type: 'sawtooth',
          f0: 146.8,
          t,
          a: 0.55,
          d: 1.8,
          vol: 0.22,
          out: o,
          lp: [400, 1400],
        });
        this.tone({
          type: 'sawtooth',
          f0: 220.2,
          t,
          a: 0.55,
          d: 1.8,
          vol: 0.14,
          out: o,
          lp: [400, 1400],
        });
        this.tone({ f0: 73.4, t, a: 0.55, d: 1.8, vol: 0.2, out: o });
        [587.3, 740, 880, 1174.7].forEach((f, i) =>
          this.bell(f, t + 0.6 + i * 0.14, 0.2, o, 2, TANPURA_BELL)
        );
        return 3.5;
      case 'strikeWarn':
        this.tone({
          type: 'sawtooth',
          f0: 110,
          f1: 300,
          t,
          a: 0.6,
          d: 0.2,
          vol: 0.18,
          out: o,
          lp: [300, 2500],
        });
        this.tone({
          type: 'sawtooth',
          f0: 112,
          f1: 303,
          t,
          a: 0.6,
          d: 0.2,
          vol: 0.12,
          out: o,
          lp: [300, 2500],
        });
        this.noise({
          t,
          d: 0.2,
          vol: 0.12,
          out: o,
          type: 'highpass',
          f0: 4000,
          a: 0.6,
        });
        return 1;
      case 'strike':
        this.noise({
          t,
          d: 0.12,
          vol: 0.8,
          out: o,
          type: 'highpass',
          f0: 200,
          a: 0.001,
        });
        this.noise({
          t,
          d: 0.9,
          vol: 0.6,
          out: o,
          type: 'lowpass',
          f0: 1500,
          f1: 200,
          a: 0.002,
        });
        this.tone({ f0: 70, f1: 30, t, d: 1.0, vol: 0.8, out: o });
        return 1.3;
      case 'thunder':
        this.noise({
          t,
          d: 3.0,
          vol: 0.45,
          out: o,
          type: 'lowpass',
          f0: 250,
          f1: 120,
          a: 0.5,
        });
        this.noise({
          t: t + 0.7,
          d: 2.5,
          vol: 0.5,
          out: o,
          type: 'lowpass',
          f0: 120,
          a: 0.8,
        });
        return 4.2;
      case 'knock':
        this.tone({ f0: 240, f1: 150, t, a: 0.002, d: 0.09, vol: 0.8, out: o });
        this.noise({ t, d: 0.05, vol: 0.5, out: o, type: 'bandpass', f0: 900 });
        return 0.2;
      case 'crumble':
        for (let i = 0; i < 8; i++) {
          this.noise({
            t: t + i * 0.05 + r() * 0.04,
            d: 0.12,
            vol: 0.25,
            out: o,
            type: 'lowpass',
            f0: 700,
            a: 0.005,
          });
        }
        this.tone({ f0: 60, f1: 40, t, d: 0.6, vol: 0.25, out: o });
        return 0.8;
      case 'tap':
        this.tone({
          type: 'triangle',
          f0: 1500,
          f1: 900,
          t,
          a: 0.001,
          d: 0.02,
          vol: 0.4,
          out: o,
        });
        return 0.1;
      case 'awaken':
        this.tone({ f0: 110, f1: 45, t, a: 0.004, d: 0.8, vol: 0.7, out: o });
        this.noise({ t, d: 0.1, vol: 0.4, out: o, type: 'lowpass', f0: 300 });
        this.tone({
          type: 'sawtooth',
          f0: 98,
          t: t + 0.1,
          a: 0.5,
          d: 2.2,
          vol: 0.22,
          out: o,
          lp: [300, 900],
        });
        this.tone({ f0: 49, t: t + 0.1, a: 0.5, d: 2.2, vol: 0.25, out: o });
        return 3;
      case 'boon':
        this.bell(587.3, t, 0.25, o, 1.6, TANPURA_BELL);
        this.bell(880, t + 0.12, 0.22, o, 1.6, TANPURA_BELL);
        this.tone({ f0: 440, f1: 880, t, a: 0.3, d: 0.6, vol: 0.1, out: o });
        for (let i = 0; i < 4; i++) {
          this.tone({
            f0: 2000 + r() * 2500,
            t: t + 0.1 + i * 0.07,
            d: 0.15,
            vol: 0.03,
            out: o,
          });
        }
        return 2.2;
      case 'flicker':
        this.tone({
          f0: 420,
          f1: 500,
          t,
          d: 0.4,
          vol: 0.1,
          out: o,
          trem: [14, 0.06],
        });
        for (let i = 0; i < 4; i++) {
          this.noise({
            t: t + r() * 0.4,
            d: 0.03,
            vol: 0.1,
            out: o,
            type: 'highpass',
            f0: 2500,
            a: 0.001,
          });
        }
        return 0.6;
      case 'sealDull':
        this.tone({
          f0: 210,
          f1: 130,
          t,
          d: 0.18,
          vol: 0.35,
          out: o,
          lp: [600, 200],
        });
        this.noise({ t, d: 0.08, vol: 0.4, out: o, type: 'lowpass', f0: 400 });
        return 0.3;
      case 'medal':
        [587.3, 740, 880, 1174.7].forEach((f) =>
          this.bell(f, t, 0.22, o, 1.6, TANPURA_BELL)
        );
        this.noise({
          t,
          d: 0.15,
          vol: 0.06,
          out: o,
          type: 'highpass',
          f0: 6000,
        });
        return 2;
      case 'whoosh':
        this.noise({
          t,
          d: 0.35,
          vol: 0.25,
          out: o,
          type: 'bandpass',
          f0: 400,
          f1: 3000,
          q: 0.8,
          a: 0.22,
        });
        return 0.7;
      case 'drain':
        this.tone({
          type: 'triangle',
          f0: 520,
          f1: 110,
          t,
          a: 0.05,
          d: 1.5,
          vol: 0.3,
          out: o,
          lp: [2000, 200],
        });
        this.tone({
          type: 'triangle',
          f0: 436,
          f1: 92,
          t,
          a: 0.05,
          d: 1.5,
          vol: 0.15,
          out: o,
          lp: [2000, 200],
        });
        return 1.8;
      case 'fill':
        this.tone({
          type: 'sawtooth',
          f0: 110,
          f1: 440,
          t,
          a: 1.3,
          d: 0.3,
          vol: 0.28,
          out: o,
          lp: [300, 6000],
        });
        this.tone({
          type: 'sawtooth',
          f0: 111,
          f1: 444,
          t,
          a: 1.3,
          d: 0.3,
          vol: 0.2,
          out: o,
          lp: [300, 6000],
        });
        this.noise({
          t,
          d: 0.3,
          vol: 0.2,
          out: o,
          type: 'bandpass',
          f0: 500,
          f1: 4000,
          a: 1.3,
        });
        for (const f of [587.3, 740, 880])
          this.bell(f, t + 1.5, 0.2, o, 1.5, TANPURA_BELL);
        return 3.5;
    }
  }

  // ------------------------------------------------------------ music
  private startMood(mood: Mood): void {
    const c = this.ctx;
    const g = this.g;
    if (!c || !g) return;
    const cfg = MOODS[mood];
    const t = c.currentTime;
    this.stopMood(false);

    const gain = c.createGain();
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(1, t + FADE);
    gain.connect(g.music);
    const lp = c.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = cfg.brightness + this.intensity * 7000;
    lp.Q.value = 0.4;
    lp.connect(gain);

    const lfo = c.createOscillator();
    lfo.frequency.value = 5;
    const vib = c.createGain();
    vib.gain.value = 14; // cents
    lfo.connect(vib);

    const bus: Bus = {
      mood,
      cfg,
      gain,
      lp,
      vib,
      srcs: [],
      rng: mulberry32(cfg.seed),
      queue: [],
      nextPhrase: 4,
      deg: 4,
      lastF: 0,
      startT: t,
    };
    bus.srcs.push(this.track(lfo, t));
    this.buildPad(bus, c);
    this.cur = bus;
    this.stepN = 0;
    this.nextT = t + 0.08;
    this.schedule();
  }

  private buildPad(b: Bus, c: Ctx): void {
    const { cfg, lp } = b;
    const t = b.startT;
    const f = c.createBiquadFilter();
    f.type = 'lowpass';
    const env = c.createGain();
    if (cfg.pad === 'none') return;
    f.connect(env);
    env.connect(lp);
    let waves: OscillatorType = 'sawtooth';
    let freqs = [cfg.root, cfg.root * 1.5, cfg.root * 2];
    if (cfg.pad === 'rise') {
      f.frequency.setValueAtTime(180, t);
      f.frequency.exponentialRampToValueAtTime(5000, t + 22);
      env.gain.setValueAtTime(0.01, t);
      env.gain.linearRampToValueAtTime(0.12, t + 22);
    } else if (cfg.pad === 'warm') {
      f.frequency.value = 1800;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.05, t + 3);
      freqs = [cfg.root, cfg.root * 1.5, cfg.root * 2, cfg.root * 3];
    } else {
      waves = 'sine';
      f.frequency.value = 900;
      env.gain.setValueAtTime(0, t);
      env.gain.linearRampToValueAtTime(0.1, t + 3);
      freqs = [cfg.root, cfg.root * 1.5];
    }
    freqs.forEach((fr, i) => {
      if (this.voices >= MAX_VOICES) return;
      const o = c.createOscillator();
      o.type = waves;
      o.frequency.value = fr;
      o.detune.value = (i % 2 ? 6 : -6) * (waves === 'sine' ? 0.3 : 1);
      o.connect(f);
      b.srcs.push(this.track(o, t));
    });
  }

  private stopMood(fadeAll: boolean): void {
    const b = this.cur;
    const c = this.ctx;
    if (!b || !c) {
      if (fadeAll) this.clearTimer();
      return;
    }
    const t = c.currentTime;
    b.gain.gain.cancelScheduledValues(t);
    b.gain.gain.setValueAtTime(b.gain.gain.value, t);
    b.gain.gain.linearRampToValueAtTime(0, t + FADE);
    const srcs = b.srcs;
    setTimeout(
      () => {
        for (const s of srcs) {
          try {
            s.stop();
          } catch {
            /* already stopped */
          }
        }
        try {
          b.gain.disconnect();
          b.lp.disconnect();
        } catch {
          /* ok */
        }
      },
      (FADE + 0.2) * 1000
    );
    this.cur = null;
    if (fadeAll) this.clearTimer();
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearTimeout(this.timer);
      this.timer = null;
    }
  }

  private schedule(): void {
    if (this.timer !== null) return;
    this.timer = setTimeout(this.tick, TICK_MS);
  }

  private tick = (): void => {
    this.timer = null;
    try {
      const c = this.ctx;
      const b = this.cur;
      if (!c || !b) return;
      if (this.muted || this.hidden) {
        this.nextT = c.currentTime + 0.1;
      } else {
        const stepDur = 30 / b.cfg.bpm;
        while (this.nextT < c.currentTime + LOOKAHEAD) {
          this.scheduleStep(b, this.stepN, this.nextT, stepDur);
          this.nextT += stepDur;
          this.stepN++;
        }
      }
      this.schedule();
    } catch {
      this.schedule();
    }
  };

  private degFreq(cfg: MoodCfg, deg: number): number {
    const n = cfg.scale.length;
    const oct = Math.floor(deg / n);
    const idx = ((deg % n) + n) % n;
    return (
      cfg.root *
      cfg.leadMul *
      Math.pow(2, ((cfg.scale[idx] ?? 0) + 12 * oct) / 12)
    );
  }

  private scheduleStep(b: Bus, s: number, t: number, stepDur: number): void {
    const cfg = b.cfg;
    const I = this.intensity;
    const r = b.rng;

    // tanpura: Pa Sa Sa Sa(low)
    if (cfg.drone > 0 && s % 4 === 0 && this.g) {
      const strings = [cfg.root * 0.749, cfg.root, cfg.root, cfg.root / 2];
      const f = strings[(s / 4) % 4] ?? cfg.root;
      this.tone({
        f0: f,
        t,
        a: 0.01,
        d: 3.2,
        vol: cfg.drone,
        out: b.lp,
        wave: this.g.tanpura,
      });
    }

    // percussion (bypasses the brightness filter)
    if (cfg.perc === 'tabla') {
      const tier = clamp(cfg.tier + Math.floor(I * 2.99), 0, 2);
      const beat = s >> 1;
      if ((s & 1) === 0) {
        const bol = THEKA[beat % 16] ?? 'dha';
        if (tier === 0) {
          if (beat % 8 === 0) this.tabla('dha', t, 0.5, b);
        } else {
          this.tabla(bol, t, beat % 16 === 0 ? 0.75 : 0.55, b);
        }
      } else if (tier >= 2) {
        if (r() < 0.55) this.tabla('na', t, 0.22, b);
        if (beat % 16 === 15) this.tabla('ta', t, 0.35, b);
      }
    } else if (cfg.perc === 'dhol') {
      const pat =
        cfg.tier + Math.floor(I * 1.99) >= 2 ? DHOL_BOSS : DHOL_TENSION;
      const ch = pat[s % 8];
      const lv = 0.6 + I * 0.3;
      if (ch === 'B') this.dhol(t, lv, b, false);
      else if (ch === 'b') this.dhol(t, lv * 0.55, b, false);
      else if (ch === 's') this.dhol(t, lv * 0.5, b, true);
      if ((s & 1) === 1 && I > 0.5 && r() < 0.6) this.tabla('na', t, 0.2, b);
    }

    // flute lead
    if (cfg.lead > 0) {
      if (b.queue.length === 0 && s >= b.nextPhrase) this.genPhrase(b, s);
      let e = b.queue[0];
      while (e && e.at <= s) {
        b.queue.shift();
        const dur = e.len * stepDur * 0.95;
        this.flute(
          b,
          this.degFreq(cfg, e.deg),
          t,
          dur,
          cfg.lead * (0.85 + I * 0.3)
        );
        e = b.queue[0];
      }
    }

    // bells (rise / triumph)
    if (cfg.bells > 0 && s % 2 === 0 && r() < cfg.bells * (0.4 + I * 0.6)) {
      const n = cfg.scale.length;
      const d = Math.floor(r() * n * 1.5);
      const f =
        cfg.root *
        4 *
        Math.pow(2, ((cfg.scale[d % n] ?? 0) + 12 * Math.floor(d / n)) / 12);
      this.bell(f, t, 0.1, b.lp, 1.6, TANPURA_BELL);
    }

    // crickets
    if (cfg.crickets && r() < 0.3) {
      const c = this.ctx;
      if (c && this.voices < MAX_VOICES) {
        const t0 = t + r() * stepDur;
        const o = c.createOscillator();
        o.frequency.value = 4300 + r() * 400;
        const env = c.createGain();
        env.gain.setValueAtTime(0, t0);
        for (let k = 0; k < 3; k++) {
          env.gain.setValueAtTime(0.03, t0 + k * 0.035);
          env.gain.setValueAtTime(0, t0 + k * 0.035 + 0.015);
        }
        o.connect(env);
        env.connect(b.gain);
        this.track(o, t0, t0 + 0.14);
      }
    }
  }

  private genPhrase(b: Bus, start: number): void {
    const r = b.rng;
    const quiet = b.mood === 'quiet';
    const n = quiet ? 3 + Math.floor(r() * 2) : 3 + Math.floor(r() * 4);
    const moves = [-2, -1, -1, 0, 1, 1, 2];
    const lens = quiet ? [4, 6, 8] : [2, 2, 3, 4];
    let at = start + Math.floor(r() * 3);
    let deg = b.deg;
    for (let i = 0; i < n; i++) {
      deg = clamp(deg + (moves[Math.floor(r() * moves.length)] ?? 0), -2, 9);
      const last = i === n - 1;
      if (last) deg = r() < 0.6 ? 0 : 4;
      const len = last ? 8 : (lens[Math.floor(r() * lens.length)] ?? 2);
      b.queue.push({ at, deg, len });
      at += len + (r() < 0.25 ? 1 : 0);
    }
    b.deg = deg;
    const [lo, hi] = b.cfg.gap;
    b.nextPhrase = at + lo + Math.floor(r() * (hi - lo + 1));
  }

  private flute(b: Bus, f: number, t: number, dur: number, vol: number): void {
    const c = this.ctx;
    const g = this.g;
    if (!c || !g || this.voices >= MAX_VOICES - 3) return;
    const end = t + dur;
    const rel = 0.18;
    const env = c.createGain();
    env.gain.setValueAtTime(FLOOR, t);
    env.gain.exponentialRampToValueAtTime(vol, t + 0.07);
    env.gain.exponentialRampToValueAtTime(vol * 0.8, end);
    env.gain.exponentialRampToValueAtTime(FLOOR, end + rel);
    env.connect(b.lp);
    const make = (type: OscillatorType, level: number): void => {
      const o = c.createOscillator();
      o.type = type;
      if (b.lastF > 0 && Math.abs(Math.log2(b.lastF / f)) < 1.01) {
        o.frequency.setValueAtTime(b.lastF, t);
        o.frequency.exponentialRampToValueAtTime(f, t + 0.09); // meend glide
      } else {
        o.frequency.setValueAtTime(f, t);
      }
      b.vib.connect(o.detune);
      const lg = c.createGain();
      lg.gain.value = level;
      o.connect(lg);
      lg.connect(env);
      this.track(o, t, end + rel + 0.05);
    };
    make('sine', 1);
    make('triangle', 0.3);
    b.lastF = f;
    // breath noise
    const src = c.createBufferSource();
    src.buffer = g.noise;
    src.loop = true;
    const bp = c.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = Math.min(f * 3, 5000);
    bp.Q.value = 1.2;
    const bg = c.createGain();
    bg.gain.setValueAtTime(FLOOR, t);
    bg.gain.exponentialRampToValueAtTime(vol * 0.18, t + 0.04);
    bg.gain.exponentialRampToValueAtTime(vol * 0.05, t + 0.2);
    bg.gain.exponentialRampToValueAtTime(FLOOR, end + rel);
    src.connect(bp);
    bp.connect(bg);
    bg.connect(b.lp);
    this.track(src, t, end + rel + 0.05);
  }

  // ------------------------------------------------------------ percussion
  private tabla(bol: string, t: number, v: number, b: Bus): void {
    const out = b.gain;
    const root = b.cfg.root;
    const ge = (vv: number): void => {
      this.tone({ f0: 150, f1: 62, t, a: 0.002, d: 0.28, vol: 0.9 * vv, out });
      this.noise({
        t,
        d: 0.03,
        vol: 0.3 * vv,
        out,
        type: 'lowpass',
        f0: 400,
        a: 0.001,
      });
    };
    const na = (vv: number): void => {
      this.tone({ f0: root * 2, t, a: 0.001, d: 0.09, vol: 0.5 * vv, out });
      this.noise({
        t,
        d: 0.025,
        vol: 0.4 * vv,
        out,
        type: 'highpass',
        f0: 3000,
        a: 0.001,
      });
    };
    const tin = (vv: number): void => {
      this.tone({ f0: root * 2, t, a: 0.001, d: 0.35, vol: 0.5 * vv, out });
      this.tone({
        f0: root * 2 * 2.4,
        t,
        a: 0.001,
        d: 0.2,
        vol: 0.18 * vv,
        out,
      });
      this.noise({
        t,
        d: 0.02,
        vol: 0.25 * vv,
        out,
        type: 'highpass',
        f0: 3000,
        a: 0.001,
      });
    };
    switch (bol) {
      case 'dha':
        ge(v);
        na(v * 0.8);
        break;
      case 'dhin':
        ge(v * 0.9);
        tin(v * 0.6);
        break;
      case 'tin':
        tin(v);
        break;
      case 'ta':
        this.noise({
          t,
          d: 0.03,
          vol: 0.4 * v,
          out,
          type: 'bandpass',
          f0: 4000,
          a: 0.001,
        });
        this.tone({ f0: root * 4, t, a: 0.001, d: 0.04, vol: 0.3 * v, out });
        break;
      default:
        na(v);
    }
  }

  private dhol(t: number, v: number, b: Bus, slap: boolean): void {
    const out = b.gain;
    if (slap) {
      this.noise({
        t,
        d: 0.04,
        vol: 0.4 * v,
        out,
        type: 'bandpass',
        f0: 2200,
        q: 1,
        a: 0.001,
      });
      return;
    }
    this.tone({ f0: 95, f1: 38, t, a: 0.003, d: 0.5, vol: v, out });
    this.noise({
      t,
      d: 0.08,
      vol: 0.4 * v,
      out,
      type: 'lowpass',
      f0: 250,
      a: 0.001,
    });
  }
}
