// An eagle from above, which circles over the battle. It is made like the Great Hawk, but dark with a white head.
import { light, M, type Material, part } from './kit';
import { nowAt } from './home';
import { SIDES } from './hutKit';
import { feather } from './windSlinger';
import { wing } from './hawkRider';
import { onStage } from './stage';
import { brushed, form, type G, oval } from './paint';

const DARK: Material = { hi: '#c98a55', base: '#6e4430', low: '#3f2622', deep: '#170c12' };

/** It flies to the right, 124 wide. `flap` goes from -1 to 1. */
export function eagle(g: G, flap: number): void {
  const span = 205 * (0.74 + 0.26 * flap); const now = nowAt(0);
  light.color = '#ffe0a8';
  g.save(); g.scale(0.27, 0.27);
  onStage(g, (body) => {
    for (const s of SIDES) wing(body, [26, s * 14], [-46 + flap * 14, s * span], [-92, s * 8], false, 0, now);
    for (let i = 0; i < 7; i++) { const q = Math.abs(i - 3); feather(body, [-34, (i - 3) * 5], Math.PI - (i - 3) * 0.13, 84 - q * 5, 24, i % 2 === 0 ? M.PLUME : DARK, null); }
    part(body, form([[56, 0], [34, -21], [-6, -25], [-50, -11], [-58, 0], [-50, 11], [-6, 25], [34, 21]]), DARK, { size: 0.8, paint: () => { for (let i = 0; i < 24; i++) { const [x, y] = [-44 + (i % 6) * 15, -16 + Math.floor(i / 6) * 11]; brushed(body, [[x + 10, y], [x, y + 1], [x - 10, y]], i % 3 === 0 ? '#c98a55' : '#3a2220', 5, 0.7); } } });
    part(body, form([[108, 2, true], [98, -7], [84, -8], [84, 8], [98, 8]]), M.BEAK, { size: 0.35 });
    part(body, form([[92, 0], [80, -15], [58, -16], [40, -10], [44, 0], [40, 10], [58, 16], [80, 15]]), M.BONE, { size: 0.5 });
    for (const s of SIDES) { body.fillStyle = '#1a0c10'; body.fill(oval(80, s * 9, 3.4, 2.4).path); }
  }, [160, 250, 130, 250]);
  g.restore();
}
