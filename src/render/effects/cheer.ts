import { LANE_LENGTH, type PlayerId, staysInFront } from '../../sim';
import type { Moment, Snapshot } from './moments';

/** Only a real fight is worth it: this many enemies, and no more than this long ago, in ticks. */
const FIGHT = { enemies: 3, ticks: 300 };
/** At most one cheer per side in this time, in ticks. */
const EVERY = 200;
/**
 * No enemy may be this close to anyone, in lane units. One who comes closer ends it at once. Those who
 * got past the enemy don't count, because they are still busy there.
 */
const CLEAR = 20_000;
/** Who stands this close to the last one who fell joins in. */
const GROUP = 26_000;
/** In milliseconds of play. The enemy cheers less. */
const LASTS = [1_050, 700] as const;
const HOPS = [13, 6] as const;
const HOP_MS = 350;
/** Not everyone starts at the same moment. */
const LATEST = 180;

/** How someone cheers: how high their hop is now, in pixels, and how far through it, from 0 to 1. */
export interface CheerPose {
  hop: number;
  phase: number;
}

/** Notices when a group has won a fight. The rules know nothing about it, so nobody waits. */
export class Cheers {
  /** When enemies of each player fell, in ticks of match time. */
  readonly #fallen: [number[], number[]] = [[], []];
  readonly #last: [number, number] = [-Infinity, -Infinity];
  /** Who cheers: how long ago they started, and how often they had attacked by then. */
  readonly #cheering = new Map<
    string,
    { player: PlayerId; id: number; age: number; attacks: number }
  >();

  /** Call after every tick of match time. */
  record(
    after: readonly [Snapshot, Snapshot],
    before: readonly [Snapshot, Snapshot],
    moments: readonly Moment[],
  ): void {
    const { clock } = after[0];
    for (const player of [0, 1] as const) {
      const other = player === 0 ? 1 : 0;
      const { units } = after[player];
      const army = units.filter(staysInFront);
      const isClear = after[other].units.every((foe) =>
        army.every(({ progress }) => Math.abs(LANE_LENGTH - foe.progress - progress) > CLEAR),
      );
      const attacks = new Map(units.map((unit) => [unit.id, unit.attacks]));
      for (const [key, one] of this.#cheering) {
        if (one.player !== player) continue;
        // Whoever is gone, or strikes at the castle, has something else to do.
        if (!isClear || attacks.get(one.id) !== one.attacks) this.#cheering.delete(key);
      }
      const fell = moments.flatMap((moment) =>
        moment.kind === 'death' && moment.player === other ? [moment.id] : [],
      );
      const recent = [
        ...this.#fallen[player].filter((at) => clock - at < FIGHT.ticks),
        ...fell.map(() => clock),
      ];
      this.#fallen[player] = recent;
      const isWon = fell.length > 0 && isClear && recent.length >= FIGHT.enemies;
      if (!isWon || clock - this.#last[player] < EVERY) continue;
      const places = before[other].units.filter(({ id }) => fell.includes(id));
      const at = LANE_LENGTH - Math.max(0, ...places.map(({ progress }) => progress));
      const group = units.filter(({ progress }) => Math.abs(progress - at) <= GROUP);
      if (group.length === 0) continue;
      this.#last[player] = clock;
      this.#fallen[player] = [];
      for (const { id, attacks } of group) {
        const age = -((id * 67) % LATEST);
        this.#cheering.set(`${player}-${id}`, { player, id, age, attacks });
      }
    }
  }

  /** `elapsed` is play time since the last frame, in milliseconds. */
  update(elapsed: number): void {
    for (const [key, one] of this.#cheering) {
      one.age += elapsed;
      if (one.age >= LASTS[one.player]) this.#cheering.delete(key);
    }
  }

  /** `null` for everyone who doesn't cheer now. The calm version has no hops. */
  poseOf(player: PlayerId, id: number, calm: boolean): CheerPose | null {
    const one = this.#cheering.get(`${player}-${id}`);
    if (one === undefined || one.age < 0) return null;
    const phase = (one.age / HOP_MS) % 1;
    return { hop: calm ? 0 : Math.sin(phase * Math.PI) * HOPS[player], phase: calm ? 0.5 : phase };
  }
}
