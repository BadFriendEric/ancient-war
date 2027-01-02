import { createOpponent } from '../../src/ai/opponents.ts';
import { SimRunner, TICK_RATE, viewFor } from '../../src/sim/index.ts';
import { toLane, ROAD_LENGTH } from '../../src/render/map.ts';
import { stackUnits } from '../../src/render/stacks.ts';
/** How often units change their row while they live, and how far they are drawn from where they fight. */
export function rows(seed, deepPlaces) {
  const r = new SimRunner(seed);
  const o = [createOpponent('adapter', seed + 100_000), createOpponent('adapter', seed)];
  let changes = 0,
    life = 0;
  const away = [],
    awayToday = [];
  const row = new Map();
  while (r.state.result === null) {
    r.stepOnce(() => {
      o.forEach((one, p) => {
        const c = one(viewFor(r.state, p), r.rules);
        if (c) r.send(p, c);
      });
    });
    if (r.state.choice || r.state.clock % 2) continue;
    r.state.players.forEach(({ units }, p) => {
      const sorted = stackUnits(units, toLane(36)).flatMap((s) => s.units);
      const at = deepPlaces(sorted, toLane, p);
      for (const u of units) {
        const a = at.get(u.id);
        const key = `${p}-${u.id}`;
        const before = row.get(key);
        if (before !== undefined && before !== a.across) changes++;
        row.set(key, a.across);
        life += 0.1;
        if (r.state.clock > 360 * TICK_RATE && r.state.clock % 40 === 0)
          away.push(((u.progress - a.progress) / 100000) * ROAD_LENGTH);
      }
      if (r.state.clock > 360 * TICK_RATE && r.state.clock % 40 === 0)
        for (const s of stackUnits(units, toLane(36)))
          s.units.forEach((u) =>
            awayToday.push(((u.progress - s.progress) / 100000) * ROAD_LENGTH),
          );
    });
  }
  return { changes, life, away, awayToday };
}
