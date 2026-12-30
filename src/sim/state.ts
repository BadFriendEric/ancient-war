import { createRng, type RngState } from './rng';

/** The whole match. Must stay plain JSON data: no classes, functions, Maps or undefined. */
export interface SimState {
  /** Number of completed ticks. */
  tick: number;
  rng: RngState;
  /** PLACEHOLDER: something visible that moves. Remove when gameplay starts. */
  marker: { position: number; direction: 1 | -1 };
  /** PLACEHOLDER: pings received per player. Remove when gameplay starts. */
  pings: [number, number];
}

export type DeepReadonly<T> = T extends object
  ? { readonly [K in keyof T]: DeepReadonly<T[K]> }
  : T;

export function createSim(seed: number): SimState {
  return {
    tick: 0,
    rng: createRng(seed),
    marker: { position: 0, direction: 1 },
    pings: [0, 0],
  };
}
