import type { GameObjects, Scene } from 'phaser';
import type { PlayerId } from '../../../sim';
import type { Point } from '../../map';
import type { Effects } from '../Effects';

/** Someone who has just fallen, as they were last drawn. */
export interface Body {
  /** At its last place and size. The fall may change it in any way, and it is destroyed afterwards. */
  picture: GameObjects.Image;
  player: PlayerId;
  feet: Point;
  /** 1 or -1: where it is thrown. */
  away: number;
  level: number;
  /** The gate of its own castle. */
  home: Point;
  /**
   * Shows how far it has fallen, from 0 to 1, if someone has drawn that. Returns `false` if not,
   * and then the picture has to be tilted instead.
   */
  falling: (phase: number) => boolean;
}

export interface Tools {
  scene: Scene;
  effects: Effects;
  calm: boolean;
  /** Whether there is room for all details. */
  detailed: boolean;
}

export interface Fall {
  ms: number;
  draw: (age: number) => void;
  end?: () => void;
}

export type Way = (body: Body, tools: Tools) => Fall;

export const random = (low: number, high: number): number => low + Math.random() * (high - low);
export const clamp = (t: number): number => Math.min(1, Math.max(0, t));
/** How far `age` is between two moments, from 0 to 1. */
export const between = (age: number, from: number, to: number): number =>
  clamp((age - from) / (to - from));
/** Starts and ends slowly. */
export const eased = (t: number): number => t * t * (3 - 2 * t);

/** Runs something the first time it is called. */
export function once(run: () => void): () => void {
  let done = false;
  return () => {
    if (done) return;
    done = true;
    run();
  };
}

export function mixed(from: number, to: number, t: number): number {
  const part = (shift: number) => {
    const [a, b] = [(from >> shift) & 0xff, (to >> shift) & 0xff];
    return Math.round(a + (b - a) * t) << shift;
  };
  return part(16) | part(8) | part(0);
}
