import { createOpponent } from '../../src/ai/opponents.ts';
import { LANE_LENGTH, SimRunner, TICK_RATE, viewFor } from '../../src/sim/index.ts';
import { stackUnits } from '../../src/render/stacks.ts';
import { ROAD_LENGTH, toLane } from '../../src/render/map.ts';
/** How full the road is, every 2 seconds of a match between two scripted players. */
export function survey(seed) {
  const runner = new SimRunner(seed);
  const [you, foe] = [createOpponent('adapter', seed + 100_000), createOpponent('adapter', seed)];
  const ask = () => {
    const [a, b] = [
      you(viewFor(runner.state, 0), runner.rules),
      foe(viewFor(runner.state, 1), runner.rules),
    ];
    if (a) runner.send(0, a);
    if (b) runner.send(1, b);
  };
  const out = [];
  let last = -1;
  while (runner.state.result === null) {
    runner.stepOnce(ask);
    const { clock, choice, players } = runner.state;
    if (choice || clock % (2 * TICK_RATE) !== 0 || clock === last) continue;
    last = clock;
    const places = players.flatMap(({ units }, p) =>
      units.map(
        ({ progress }) =>
          ((p === 0 ? progress : LANE_LENGTH - progress) / LANE_LENGTH) * ROAD_LENGTH,
      ),
    );
    out.push({
      seed,
      t: clock / TICK_RATE,
      n: players.map(({ units }) => units.length),
      dense: Math.max(0, ...places.map((p) => places.filter((q) => q >= p && q < p + 200).length)),
      groups: players.reduce((sum, { units }) => sum + stackUnits(units, toLane(36)).length, 0),
      types: [...new Set(players.flatMap(({ units }) => units.map(({ type }) => type)))],
      level3: players.flatMap(({ units }) => units).filter(({ level }) => level === 3).length,
      defences: players.map(({ buildings }) =>
        buildings.flatMap((one) =>
          one && ['watchfire', 'healingPool', 'sleepingGiant', 'mirrorPool'].includes(one.type)
            ? [one.type]
            : [],
        ),
      ),
      at: places.length === 0 ? 0 : Math.round(places.reduce((a, b) => a + b, 0) / places.length),
    });
  }
  return out;
}
