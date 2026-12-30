/** Simulation ticks per second. Independent of the display's frame rate. */
export const TICK_RATE = 20;

export const TICK_MS = 1000 / TICK_RATE;

/** The most real time one frame may simulate. Anything beyond this is dropped. */
export const MAX_CATCH_UP_MS = 250;

/** Lane positions are whole numbers from 0 (player 0's base) to this (player 1's base). */
export const LANE_LENGTH = 1000;
