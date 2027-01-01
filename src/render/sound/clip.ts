/** Samples per second. Enough for everything here, and quick to compute on a phone. */
export const RATE = 32_000;

/** Ratios and strengths of the tones in something that is struck, lowest first. */
const MODES = {
  /** A stretched skin. Its higher tones are strong, because phones can't play the lowest one. */
  skin: [
    [1, 1],
    [1.59, 0.8],
    [2.14, 0.65],
    [2.65, 0.45],
    [3.16, 0.35],
    [4.15, 0.22],
  ],
  wood: [
    [1, 1],
    [2.57, 0.45],
    [4.64, 0.18],
  ],
  bone: [
    [1, 1],
    [2.76, 0.6],
    [5.4, 0.35],
    [8.93, 0.15],
  ],
  stone: [
    [1, 1],
    [1.47, 0.7],
    [2.09, 0.6],
    [2.56, 0.45],
    [3.39, 0.3],
    [4.9, 0.2],
  ],
} as const;
export type Material = keyof typeof MODES;

interface Noise {
  /** Where the filter begins and ends, in hertz. */
  from: number;
  to?: number;
  /** How narrow it is. From about 4 on, it whistles. */
  q?: number;
  pass?: 'low' | 'band' | 'high';
  volume: number;
  /** In seconds. */
  attack?: number;
  /** How quickly it fades after that: 1 is even, more is quicker at first. */
  fade?: number;
}

/**
 * A short recording that is computed instead of recorded: skins, bone, wood, stone, water and breath.
 * The same seed always gives the same sound.
 */
export class Clip {
  data: Float32Array;
  #seed: number;

  constructor(seconds: number, seed = 1) {
    this.data = new Float32Array(Math.ceil(seconds * RATE));
    this.#seed = seed * 2_654_435_761;
  }

  get seconds(): number {
    return this.data.length / RATE;
  }

  /** From 0 up to 1. */
  random(): number {
    this.#seed = (this.#seed + 0x6d2b79f5) | 0;
    let t = Math.imul(this.#seed ^ (this.#seed >>> 15), 1 | this.#seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4_294_967_296;
  }

  between(low: number, high: number): number {
    return low + this.random() * (high - low);
  }

  /** A tone that fades away. `bend` is how much higher it starts, as a share, for `bendFor` seconds. */
  tone(at: number, hertz: number, volume: number, decay: number, bend = 0, bendFor = 0.03): this {
    const { data } = this;
    const start = Math.floor(at * RATE);
    const end = Math.min(data.length, start + Math.ceil(decay * 6 * RATE));
    const fade = Math.exp(-1 / (decay * RATE));
    const unbend = Math.exp(-1 / (bendFor * RATE));
    let [level, bent, phase] = [volume, bend, 0];
    const step = (2 * Math.PI * hertz) / RATE;
    for (let i = start; i < end; i++) {
      // The first millisecond rises, so that nothing clicks.
      data[i] = (data[i] ?? 0) + Math.sin(phase) * level * Math.min(1, (i - start) / 24);
      phase += step * (1 + bent);
      level *= fade;
      bent *= unbend;
    }
    return this;
  }

  /** Something hard is struck. `length` is how long its lowest tone rings, in seconds. */
  knock(at: number, material: Material, hertz: number, volume: number, length: number): this {
    for (const [ratio, strength] of MODES[material]) {
      const loose = this.between(0.985, 1.015);
      if (hertz * ratio > RATE * 0.45) continue;
      this.tone(at, hertz * ratio * loose, volume * strength, length / Math.sqrt(ratio));
    }
    const click = { from: Math.min(9_000, hertz * 5), q: 0.8, volume: volume * 0.5, fade: 3 };
    return this.noise(at, 0.012, click);
  }

  /** A large drum: the skin gives way at first, so its tone falls. */
  drum(at: number, hertz: number, volume: number, length = 0.22): this {
    for (const [ratio, strength] of MODES.skin) {
      const ring = length / ratio ** 0.7;
      this.tone(at, hertz * ratio, volume * strength, ring, 0.55, 0.035);
    }
    const slap = { from: 1_500, to: 320, q: 0.6, volume: volume * 0.5, fade: 3 };
    return this.noise(at, 0.06, slap);
  }

  /** Wind, breath, hiss or rumble: noise through a filter that can move. */
  noise(
    at: number,
    seconds: number,
    { from, to = from, q = 0.7, pass = 'band', volume, attack = 0.002, fade = 1.5 }: Noise,
  ): this {
    const { data } = this;
    const start = Math.floor(at * RATE);
    const length = Math.ceil(seconds * RATE);
    const rise = Math.max(1, attack * RATE);
    let [low, band] = [0, 0];
    let [a1, a2, a3] = [0, 0, 0];
    const k = 1 / q;
    for (let i = 0; i < length && start + i < data.length; i++) {
      if (i % 32 === 0) {
        const hertz = from * (to / from) ** (i / length);
        const g = Math.tan((Math.PI * Math.min(hertz, RATE * 0.45)) / RATE);
        a1 = 1 / (1 + g * (g + k));
        a2 = g * a1;
        a3 = g * a2;
      }
      const white = this.random() * 2 - 1;
      const v3 = white - low;
      const v1 = a1 * band + a2 * v3;
      const v2 = low + a2 * band + a3 * v3;
      band = 2 * v1 - band;
      low = 2 * v2 - low;
      const out = pass === 'low' ? v2 : pass === 'band' ? v1 * k : white - k * v1 - v2;
      const level =
        i < rise ? i / rise : Math.max(0, 1 - (i - rise) / Math.max(1, length - rise)) ** fade;
      data[start + i] = (data[start + i] ?? 0) + out * level * volume;
    }
    return this;
  }

  /** A drop of water: a bubble that closes, so its tone rises. */
  drip(at: number, hertz: number, volume: number, length = 0.05): this {
    return this.tone(at, hertz * 1.9, volume, length, -0.55, length * 0.9);
  }

  /** Many small things at random moments, more of them at the beginning if `thins`. */
  scatter(at: number, seconds: number, count: number, thins: boolean, each: (at: number) => void) {
    for (let i = 0; i < count; i++) {
      const share = this.random();
      each(at + seconds * (thins ? share * share : share));
    }
    return this;
  }

  /** Burning wood. */
  crackle(at: number, seconds: number, count: number, volume: number): this {
    return this.scatter(at, seconds, count, true, (t) => {
      const snap = {
        from: this.between(1_600, 6_500),
        q: 1.4,
        volume: volume * this.between(0.25, 1),
        fade: 3,
      };
      this.noise(t, this.between(0.004, 0.016), snap);
    });
  }

  /** Seeds in a gourd, or small bones on a string. */
  rattle(at: number, seconds: number, count: number, volume: number, hertz = 5_200): this {
    return this.scatter(at, seconds, count, false, (t) => {
      const grain = {
        from: hertz * this.between(0.75, 1.3),
        q: 2,
        volume: volume * this.between(0.4, 1),
        fade: 2,
      };
      this.noise(t, 0.012, grain);
    });
  }

  /** A horn of an animal: brighter the louder it is blown, and a little out of tune at first. */
  horn(at: number, seconds: number, hertz: number, volume: number, bright = 1): this {
    const { data } = this;
    const start = Math.floor(at * RATE);
    const length = Math.ceil(seconds * RATE);
    const phases = Array.from({ length: 9 }, () => this.random() * 6);
    for (let i = 0; i < length && start + i < data.length; i++) {
      const t = i / RATE;
      const left = seconds - t;
      const level = Math.min(1, t / 0.09) * Math.min(1, left / 0.28);
      const shake = 1 + 0.006 * Math.sin(t * 31) * Math.min(1, t * 2) - 0.09 * Math.exp(-t * 26);
      let sum = 0;
      for (let n = 1; n <= phases.length; n++) {
        const phase = (phases[n - 1] ?? 0) + (2 * Math.PI * hertz * n * shake) / RATE;
        phases[n - 1] = phase;
        sum += (Math.sin(phase) * (level * bright) ** ((n - 1) * 0.55)) / n ** 0.85;
      }
      data[start + i] = (data[start + i] ?? 0) + sum * level * volume * 0.4;
    }
    const breath = { from: hertz * 5, q: 0.8, volume: volume * 0.12, attack: 0.05, fade: 0.6 };
    return this.noise(at, seconds, breath);
  }

  /** A large throat: rough pulses, shaped by a mouth that opens and closes. */
  growl(
    at: number,
    seconds: number,
    {
      from,
      to,
      volume,
      rough = 0.25,
      mouth,
    }: {
      from: number;
      to: number;
      volume: number;
      /** How uneven its voice is. */
      rough?: number;
      /** The two strongest tones of the mouth, in hertz, at the beginning, in the middle and at the end. */
      mouth: readonly (readonly [number, number])[];
    },
  ): this {
    const { data } = this;
    const start = Math.floor(at * RATE);
    const length = Math.ceil(seconds * RATE);
    const filters = [0, 1].map(() => ({ low: 0, band: 0, g: 0 }));
    let [phase, jitter, flow] = [0, 1, 0];
    for (let i = 0; i < length && start + i < data.length; i++) {
      const share = i / length;
      if (i % 32 === 0) {
        const place = share * (mouth.length - 1);
        const [one, next] = [mouth[Math.floor(place)], mouth[Math.ceil(place)]];
        filters.forEach((filter, n) => {
          const [a, b] = [one?.[n] ?? 500, next?.[n] ?? 500];
          filter.g = Math.tan((Math.PI * (a + (b - a) * (place % 1))) / RATE);
        });
      }
      phase += ((from + (to - from) * share) * jitter) / RATE;
      if (phase >= 1) {
        phase -= 1;
        jitter = 1 + (this.random() - 0.5) * rough * 2;
        flow = 1 - this.random() * rough * 1.6;
      }
      // A throat opens slowly and closes at once.
      const pulse = (phase < 0.6 ? phase / 0.6 : 0) * flow - 0.25;
      const source = pulse + (this.random() - 0.5) * rough * 0.9;
      let out = 0;
      filters.forEach((filter, n) => {
        const k = 1 / (n === 0 ? 4 : 5);
        const { g } = filter;
        const a1 = 1 / (1 + g * (g + k));
        const v3 = source - filter.low;
        const v1 = a1 * (filter.band + g * v3);
        const v2 = filter.low + g * v1;
        filter.band = 2 * v1 - filter.band;
        filter.low = 2 * v2 - filter.low;
        out += v1 * (n === 0 ? 1 : 0.55);
      });
      const level = Math.min(1, share / 0.14) * Math.min(1, (1 - share) / 0.45);
      data[start + i] = (data[start + i] ?? 0) + out * level * volume;
    }
    return this;
  }

  /** Warmer and rougher, without getting louder than 1. */
  drive(amount: number): this {
    const { data } = this;
    for (let i = 0; i < data.length; i++) data[i] = Math.tanh((data[i] ?? 0) * amount);
    return this;
  }

  /** The valley answers: many soft echoes that lose their brightness. */
  echo(amount: number, length = 0.75): this {
    const { data } = this;
    const wet = new Float32Array(data.length);
    for (const ms of [29.7, 37.1, 41.1, 43.7, 53.3]) {
      const delay = Math.floor((ms / 1_000) * RATE);
      const line = new Float32Array(delay);
      let dull = 0;
      for (let i = 0; i < data.length; i++) {
        const back = line[i % delay] ?? 0;
        dull = back * 0.55 + dull * 0.45;
        line[i % delay] = (data[i] ?? 0) + dull * length;
        wet[i] = (wet[i] ?? 0) + back / 5;
      }
    }
    for (let i = 0; i < data.length; i++) data[i] = (data[i] ?? 0) + (wet[i] ?? 0) * amount;
    return this;
  }

  /** Nothing ends with a click. */
  end(seconds = 0.03): this {
    const { data } = this;
    const length = Math.min(data.length, Math.floor(seconds * RATE));
    for (let i = 0; i < length; i++) {
      const at = data.length - 1 - i;
      data[at] = ((data[at] ?? 0) * i) / length;
    }
    return this;
  }

  /** Goes on without a seam if it is played again and again. */
  loop(overlap = 0.5): this {
    const cut = Math.floor(overlap * RATE);
    const length = this.data.length - cut;
    const joined = this.data.slice(0, length);
    for (let i = 0; i < cut; i++) {
      const share = i / cut;
      joined[i] =
        (this.data[i] ?? 0) * Math.sqrt(share) +
        (this.data[length + i] ?? 0) * Math.sqrt(1 - share);
    }
    this.data = joined;
    return this;
  }
}

/**
 * How loud something is to an ear, in decibels below the loudest possible: the loudest tenth of a
 * second, with low tones counting less, as ears hear them.
 */
export function loudnessOf(data: Float32Array): number {
  const size = Math.floor(RATE / 10);
  // Two gentle steps that take away most below about 180 Hz, which small speakers can't play anyway.
  const keep = Math.exp((-2 * Math.PI * 180) / RATE);
  let [before, high, loudest, sum] = [0, 0, 0, 0];
  const squares = new Float32Array(data.length);
  for (let i = 0; i < data.length; i++) {
    const sample = data[i] ?? 0;
    high = keep * (high + sample - before);
    before = sample;
    squares[i] = high * high;
    sum += squares[i] ?? 0;
    if (i >= size) sum -= squares[i - size] ?? 0;
    loudest = Math.max(loudest, sum / size);
  }
  return 10 * Math.log10(Math.max(1e-9, loudest));
}

export const peakOf = (data: Float32Array): number =>
  data.reduce((most, sample) => Math.max(most, Math.abs(sample)), 0);

/** Brings a sound to this loudness, but never so far that it would be cut off. */
export function level(data: Float32Array, loudness: number, most = 0.9): Float32Array {
  const gain = Math.min(
    10 ** ((loudness - loudnessOf(data)) / 20),
    most / Math.max(1e-6, peakOf(data)),
  );
  return data.map((sample) => sample * gain);
}
