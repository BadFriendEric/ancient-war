import { settings } from '../settings';
import { RATE } from './clip';
import { beatLength, beatsAt, type Tension } from './drumPlan';
import { Mixer } from './mixer';
import type { Cue } from './soundPlan';
import { makeSound, type SoundName, SOUNDS } from './sounds';

/** Everything together, before it is kept from getting too loud. */
const VOLUME = 1;
/** In seconds: how quickly a sound stops that gives way, and how far ahead drums are planned. */
const STOPS = 0.03;
const AHEAD = 0.16;
/** A browser may need this long after a tap to allow sound, in milliseconds. */
const WAKES = 600;
/** Seconds between two birds. */
const BIRDS = { least: 7, most: 24 };
/** Every one of these lets a browser allow sound. Which one does is different in each. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'mousedown', 'keydown'] as const;

/** Plays the sounds. There is one for the whole game, because browsers allow only a few. */
class SoundEngine {
  #context: AudioContext | null = null;
  #out: AudioNode | null = null;
  readonly #made = new Map<SoundName, Float32Array>();
  readonly #buffers = new Map<SoundName, AudioBuffer>();
  readonly #mixer = new Mixer();
  readonly #playing = new Map<number, { source: AudioBufferSourceNode; gain: GainNode }>();
  #loops: AudioScheduledSourceNode[] = [];
  #isStarted = false;
  #isQuiet = false;
  #triedAt = -Infinity;
  #tension: Tension = 0;
  #beat = 0;
  #nextBeat = 0;
  #nextBird = 0;

  /** Call once, when the game starts. Nothing can be heard before the first tap. */
  start(): void {
    if (this.#isStarted) return;
    this.#isStarted = true;
    try {
      const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' });
      worker.onmessage = ({ data }: MessageEvent<{ name: SoundName; data: Float32Array }>) => {
        this.#made.set(data.name, data.data);
      };
    } catch (error) {
      // Each sound is then computed when it plays for the first time.
      console.warn('Sounds are made without a worker.', error);
    }
    for (const gesture of GESTURES) {
      addEventListener(
        gesture,
        () => {
          this.#triedAt = performance.now();
          this.#wake();
        },
        { capture: true, passive: true },
      );
    }
    document.addEventListener('visibilitychange', () => {
      this.#wake();
    });
  }

  /** Call every frame. `isPaused` is silent, and `tension` is what the drums follow. */
  update(isPaused: boolean, tension: Tension): void {
    this.#isQuiet = isPaused;
    this.#tension = settings().drums ? tension : 0;
    this.#wake();
    const context = this.#context;
    if (context?.state !== 'running') return;
    this.#updateValley(context);
    this.#drum(context);
  }

  play(cue: Cue, loud = 1, when = 0): void {
    const context = this.#context;
    if (context === null || this.#out === null || !this.#mayPlay) return;
    // Right after a tap, the sound waits until the browser allows it. Otherwise it is too late.
    const isWaking = performance.now() - this.#triedAt < WAKES;
    if (context.state !== 'running' && !isWaking) return;
    const now = context.currentTime;
    const start = Math.max(now, when);
    const voice = this.#mixer.admit(cue, now, Math.random(), start);
    if (voice === null) return;
    const buffer = this.#bufferOf(cue.sound);
    if (voice.instead !== null) this.#stop(context, voice.instead);
    const source = new AudioBufferSourceNode(context, { buffer, playbackRate: voice.pitch });
    const gain = new GainNode(context, { gain: voice.gain * loud });
    const side = new StereoPannerNode(context, { pan: voice.side });
    source.connect(gain).connect(side).connect(this.#out);
    source.onended = () => {
      this.#playing.delete(voice.id);
      side.disconnect();
    };
    this.#playing.set(voice.id, { source, gain });
    source.start(start);
  }

  /** What a button or a place answers when you tap it. */
  tap(sound: SoundName = 'placeChosen'): void {
    this.play({ sound, theirs: false, at: 0.5 });
  }

  get #mayPlay(): boolean {
    return settings().sound && !this.#isQuiet && document.visibilityState !== 'hidden';
  }

  /** Starts, stops or goes on, as it should be now. */
  #wake(): void {
    if (!this.#mayPlay) {
      if (this.#context?.state === 'running') void this.#context.suspend();
      return;
    }
    if (performance.now() - this.#triedAt > WAKES && this.#context === null) return;
    const context = (this.#context ??= this.#create());
    if (context !== null && context.state !== 'running' && context.state !== 'closed') {
      // Fails until the player has tapped. The next tap tries again.
      context.resume().catch(() => undefined);
    }
  }

  #create(): AudioContext | null {
    try {
      const context = new AudioContext({ latencyHint: 'interactive' });
      const volume = new GainNode(context, { gain: VOLUME });
      // Many sounds together become denser instead of too loud.
      const limit = new DynamicsCompressorNode(context, {
        threshold: -14,
        knee: 10,
        ratio: 12,
        attack: 0.003,
        release: 0.2,
      });
      volume.connect(limit).connect(context.destination);
      this.#out = volume;
      return context;
    } catch (error) {
      console.warn('This browser has no sound.', error);
      return null;
    }
  }

  #bufferOf(name: SoundName): AudioBuffer {
    const ready = this.#buffers.get(name);
    if (ready !== undefined) return ready;
    const data = this.#made.get(name) ?? makeSound(name);
    const buffer = new AudioBuffer({ length: data.length, sampleRate: RATE, numberOfChannels: 1 });
    buffer.getChannelData(0).set(data);
    this.#buffers.set(name, buffer);
    this.#made.delete(name);
    return buffer;
  }

  #stop(context: AudioContext, id: number): void {
    const voice = this.#playing.get(id);
    if (voice === undefined) return;
    this.#playing.delete(id);
    const { currentTime: now } = context;
    voice.gain.gain.setTargetAtTime(0, now, STOPS / 3);
    voice.source.stop(now + STOPS);
  }

  /** The river and the wind never stop. A bird sings now and then, if nobody fights. */
  #updateValley(context: AudioContext): void {
    const out = this.#out;
    if (out === null) return;
    const loops = ['river', 'wind'] as const;
    // They are the largest sounds, so they wait until the worker has made them.
    if (this.#loops.length === 0 && loops.every((name) => this.#made.has(name))) {
      this.#loops = loops.map((name) => {
        const buffer = this.#bufferOf(name);
        const source = new AudioBufferSourceNode(context, { buffer, loop: true });
        const side = new StereoPannerNode(context, { pan: name === 'river' ? 0.15 : -0.1 });
        source.connect(side).connect(out);
        source.start();
        return source;
      });
    }
    const now = context.currentTime;
    if (now < this.#nextBird) return;
    const isFirst = this.#nextBird === 0;
    this.#nextBird = now + BIRDS.least + Math.random() * (BIRDS.most - BIRDS.least);
    if (!isFirst && this.#tension === 0) {
      this.play({ sound: 'bird', theirs: false, at: Math.random() });
    }
  }

  #drum(context: AudioContext): void {
    const now = context.currentTime;
    if (this.#tension === 0) {
      this.#beat = 0;
      this.#nextBeat = 0;
      return;
    }
    // After a pause or a slow frame, it goes on from now.
    if (this.#nextBeat < now - 0.05) this.#nextBeat = now + 0.03;
    while (this.#nextBeat < now + AHEAD) {
      const beats = beatsAt(this.#beat, this.#tension);
      for (const { sound, loud } of beats) {
        this.play({ sound, theirs: false, at: 0.5 }, loud, this.#nextBeat);
      }
      this.#beat += 1;
      this.#nextBeat += beatLength(this.#tension);
    }
  }

  /** For measuring. */
  get status(): { state: string; voices: number; tension: Tension; made: number } {
    return {
      state: this.#context?.state ?? 'none',
      voices: this.#playing.size,
      tension: this.#tension,
      made: this.#made.size + this.#buffers.size,
    };
  }
}

export const sounds = new SoundEngine();
/** For the page with all sounds. */
export const isLoop = (name: SoundName): boolean => SOUNDS[name].loops === true;
