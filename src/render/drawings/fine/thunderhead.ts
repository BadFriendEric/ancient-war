// The Thunderhead: a storm well. Wind rises out of a ring of stones and feeds a cloud, which ropes hold down until its
// time has come. The foot is at 0,0. Everything repeats every two seconds.
import { lerp } from '../draw';
import type { Tribe } from '../drawFigure';
import { Brush, CLOTHS, curve, cycle, DARK, disc, type Point, TAU, tube, wave, WOOD } from './brush';
import { bolt } from './figures';
import { banner } from './lodges';
import { boulder, cloud, monolith } from './parts';

const { air: AIR, fire: FIRE } = CLOTHS;

/** From a small cloud to one that is ready, and `gone` while its storm crosses the valley. */
export const CLOUD_STAGES = ['idle', 'growing', 'dark', 'ready', 'gone'] as const;
export type CloudStage = (typeof CLOUD_STAGES)[number];
/** How large and how dark the cloud is, and how high it floats. */
const CLOUDS: Record<Exclude<CloudStage, 'gone'>, { size: number; dark: number; up: number }> = {
  idle: { size: 0.72, dark: 0, up: -152 },
  growing: { size: 1.16, dark: 0.34, up: -176 },
  dark: { size: 1.6, dark: 0.74, up: -202 },
  ready: { size: 1.9, dark: 1, up: -218 },
};
const POSTS = [-112, -62, 66, 114] as const;

export function drawThunderhead(g: CanvasRenderingContext2D, stage: CloudStage, time: number, tribe: Tribe): void {
  const brush = new Brush(g);
  const held = stage === 'gone' ? null : CLOUDS[stage];
  const sway = (k: number) => Math.sin(time * Math.PI + k) * 4;
  brush.ground(146, 27);
  for (const [x, h, lean] of [[-58, 72, 8], [0, 62, 0], [60, 76, -8]] as const) monolith(brush, [x, -14], 50, h, lean, { dark: 0.3 });
  // The well, and the wind in it.
  brush.light(disc(0, -6, 84, 25), '#3b4250');
  brush.light(disc(0, -7, 74, 20), DARK);
  brush.light(disc(0, -5, 62, 14), '#2c5f72', DARK, [0, 8, 0, -24]);
  const top = held === null ? -74 : held.up + 22 * held.size;
  const rings = held === null ? 2 : 6;
  for (let i = 0; i < rings; i++) {
    const up = cycle(time, i / rings);
    const r = lerp(52, 20 + (held?.size ?? 0) * 14, up);
    const y = lerp(-8, top, up);
    const turn = time * TAU + i * 2.2;
    brush.faint(Math.sin(up * Math.PI) * (held === null ? 0.4 : 0.9), () => { brush.gust(Array.from({ length: 8 }, (_, n): Point => { const a = turn + (n / 7) * 3.6; return [Math.cos(a) * r, y + Math.sin(a) * r * 0.28]; }), 11); });
  }
  const float = held === null ? 0 : wave(time) * 4;
  const knots = POSTS.map((x): Point => (held === null ? [x + Math.sign(x) * 12, 14] : [x * 0.52 * held.size, held.up + float + 10 * held.size]));
  const posts = (behind: boolean) => {
    POSTS.forEach((x, i) => {
      if ((Math.abs(x) < 100) !== behind) return;
      const foot: Point = [x, behind ? -22 : 10];
      const head: Point = [x * 1.1, foot[1] - 44];
      // Tight while the cloud pulls, and loose on the ground once it is gone.
      const to = knots[i] ?? head;
      const rope = curve([[head[0], head[1] + 8], [(head[0] + to[0]) / 2 + sway(i) * 0.5, (head[1] + to[1]) / 2 + (held === null ? 10 : 12 / held.size)], to], 8);
      brush.stroke(rope, '#4a2d2c', 8);
      brush.stroke(rope, '#c98a4a', 4.6);
      brush.fill(tube([foot, head], [15, 11]), WOOD, { size: 0.5 });
      brush.fill(tube([[head[0] - 2, head[1] + 13], [head[0] + 1, head[1] + 4]], [17, 16]), FIRE.main, { to: FIRE.dark, axis: [head[0], head[1], head[0], head[1] + 14], size: 0.4 });
    });
  };
  posts(true);
  if (held !== null) {
    const { size, dark } = held;
    const at: Point = [0, held.up + float];
    if (stage === 'ready') brush.halo(at[0], at[1], 150, 0.42 + wave(time * 2) * 0.08, '#ffc24a');
    cloud(brush, at, size, time, dark);
    // Belts of light around a cloud that has nearly enough.
    if (stage === 'dark' || stage === 'ready') {
      const beat = Math.floor(time * 2.5) % 5;
      const [x, far] = ([[-64, -96], [52, 88], [-12, 20], [78, 50], [-40, -12]] as const)[beat] ?? [0, 0];
      const spark = stage === 'ready' ? 1 : 0.6;
      bolt(brush, [at[0] + x, at[1] + 4], [at[0] + lerp(x, far, spark), at[1] + 24 + 46 * spark], 6 * spark + 1, beat);
    }
    for (const k of [0, 1, 2]) { const p = cycle(time / 2, k / 3); if (size > 1.1) brush.faint(Math.sin(p * Math.PI), () => { brush.stroke([[-50 + k * 46, at[1] + 22 * size + p * 46], [-54 + k * 46, at[1] + 22 * size + 13 + p * 46]], AIR.main, 3.4); }); }
  }
  for (const [x, y, r] of [[-84, 2, 20], [-52, 15, 18], [-16, 20, 17], [22, 20, 18], [56, 14, 17], [86, 2, 20]] as const) boulder(brush, [x, y], r, { dark: 0.12, moss: r > 18, crack: stage === 'ready' ? FIRE.glow : null });
  posts(false);
  banner(brush, -146, 96, 38, 66, tribe, sway, 1);
}
