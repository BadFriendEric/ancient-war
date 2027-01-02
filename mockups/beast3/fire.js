// Fire that is left behind in the air. A flame is where its torch has been during the last third of a second, carried up
// by its own heat. So it stands up straight when the torch is still, and becomes a long ribbon when it is swung.
import { clamp, ease, lerp } from './rig.js';
import { brushed, css, halo, luck, oval, ribbon } from './paint.js';

const TICKS = 120;

/** Where something is that left the flame `age` seconds ago. */
function drift(f, trail, age, seed, loose = 1) {
  const k = Math.min(age * TICKS, trail.past.length - 1.001);
  const [a, b] = [trail.past[Math.floor(k)].tip, trail.past[Math.floor(k) + 1].tip];
  const t = k % 1;
  const heat = trail.size * (140 * age + 210 * age * age);
  const wave = (Math.sin(f.time * Math.PI * 5 - age * 19 + seed) + 0.5 * Math.sin(f.time * Math.PI * 8 - age * 31 + seed * 2.3)) * age * 34 * trail.size * loose;
  return [lerp(a[0], b[0], t) + wave - f.ground * age * 0.75 - age * 26, lerp(a[1], b[1], t) - heat + Math.abs(wave) * 0.15];
}

const speedOf = (trail) => { const [a, b] = [trail.past[0].tip, trail.past[3]?.tip ?? trail.past[0].tip]; return (Math.hypot(a[0] - b[0], a[1] - b[1]) * TICKS) / 3; };

/** The burning shape: several tongues that share a root. `looks` are [colour, width, life], from the outside in. */
export function flame(g, f, trail, looks) {
  const { size, seed } = trail;
  // A fast flame draws itself together, so that it has a round head.
  const tight = 1 / (1 + (speedOf(trail) / 520) ** 2);
  const tongues = Array.from({ length: 5 }, (_, i) => {
    const s = seed + i * 2.4;
    const [ox, oy] = trail.edge ? trail.edge(f.joints, i / 4) : [(i - 2) * 4.2 * size * tight, 0];
    const life = (0.3 - Math.abs(i - 2) * 0.055) * (0.86 + 0.16 * Math.sin(f.time * Math.PI * 6 + s * 3) + 0.1 * Math.sin(f.time * Math.PI * 9 + s));
    return { s, ox, oy, life, wide: (18 - Math.abs(i - 2) * 2.6) * size };
  });
  for (const [color, wide, long] of looks) {
    g.fillStyle = color;
    for (const one of tongues) {
      const line = Array.from({ length: 10 }, (_, i) => { const age = (one.life * long * i) / 9; const [x, y] = drift(f, trail, age, one.s); return [x + one.ox * (1 - i / 12), y + one.oy + 2 * size]; });
      const r = (one.wide * wide * 0.68) / 2;
      g.fill(oval(line[0][0], line[0][1] - r * 0.15, r, r * 0.8).path);
      g.fill(ribbon(line, line.map((_, i) => one.wide * wide * Math.sin(Math.PI * (0.24 + 0.76 * (i / 9)) ** 0.95) + 0.1), 4).path);
    }
  }
}

/** Pieces that come loose, and glowing ash. */
export function embers(g, f, trail, [outer, core], many = 9) {
  const { size, seed } = trail;
  for (let i = 0; i < 4; i++) {
    const t = (f.time * 1.5 + i / 4 + luck(seed + i)) % 1;
    const n = Math.floor(f.time * 1.5 + i / 4 + luck(seed + i));
    const age = 0.2 + t * 0.28;
    const found = [0, 0.03, 0.065].map((d) => { const [x, y] = drift(f, trail, age + d, seed + i * 2 + n); return [x + (luck(n * 3 + i) - 0.5) * 14 * size, y]; });
    // Never longer than a flake, however fast the torch went by.
    const k = Math.min(1, 15 / (Math.hypot(found[2][0] - found[0][0], found[2][1] - found[0][1]) || 1));
    const line = found.map(([x, y]) => [lerp(found[0][0], x, k), lerp(found[0][1], y, k)]);
    brushed(g, line, css(outer, (1 - t) * 0.95), 8 * size * (1 - t), 0.7);
    brushed(g, line, css(core, 1 - t), 3.6 * size * (1 - t), 0.7);
  }
  for (let i = 0; i < many; i++) {
    const whole = f.time * 1.15 + i / many;
    const [t, n] = [whole % 1, Math.floor(whole)];
    const [x, y] = drift(f, trail, 0.08 + t * 0.78, seed + i + n, 1.5);
    const r = (0.8 + luck(i * 3 + n) * 1.5) * (1 - t * 0.7);
    halo(g, x + (luck(n * 5 + i) - 0.5) * 34 * t, y, r * 4, outer, 0.55 * (1 - t));
    g.fillStyle = css(core, 1 - t * t); g.fill(oval(x + (luck(n * 5 + i) - 0.5) * 34 * t, y, r).path);
  }
}

/** The path of a weapon that moves fast: a crescent, sharp where the weapon is now. */
export function smear(g, trail, looks, power = 1) {
  const fast = clamp((speedOf(trail) - 750) / 1600) * power;
  if (fast <= 0.02) return;
  const n = Math.min(trail.past.length - 1, 4 + Math.round(11 * fast));
  for (const [color, deep] of looks) {
    const outer = []; const back = [];
    for (let i = 0; i <= n; i++) {
      const { tip, root } = trail.past[i];
      const k = deep * fast * (1 - (i / n) ** 1.6);
      outer.push(tip); back.push([lerp(tip[0], root[0], k), lerp(tip[1], root[1], k)]);
    }
    g.fillStyle = color;
    g.beginPath();
    for (const [x, y] of [...outer, ...back.reverse()]) g.lineTo(x, y);
    g.closePath(); g.fill();
  }
}

/** Where the blow lands, fire bursts out in front. */
export function burst(g, [x, y], p, looks, [outer, core], size = 1) {
  const out = ease(p * 3.2);
  const fade = 1 - ease((p - 0.18) / 0.82);
  halo(g, x, y, (70 * fade + 10) * size, outer, 0.75 * fade);
  if (fade > 0.25) looks.forEach(([color, wide, long]) => {
    for (let i = 0; i < 13; i++) {
      const a = -1.75 + (i / 12) * 2.6 + (luck(i * 3) - 0.5) * 0.3;
      const far = (34 + luck(i * 7) * 46) * size * long;
      const [near, tip] = [far * (0.1 + p * 0.95) * out, far * (0.35 + p * 0.75) * out + 8];
      const at = (r, bend) => [x + Math.cos(a) * r - bend * 10, y + Math.sin(a) * r * 0.9 - p * p * 34 * (r / 60) - bend * 9];
      brushed(g, [at(near, 0), at((near + tip) / 2, p * 0.5), at(Math.max(tip, near + 4), p * 1.5)], color, 15 * size * wide * ((fade - 0.25) / 0.75) * out + 0.2, 0.8);
    }
  });
  for (let i = 0; i < 24; i++) {
    const a = -2 + luck(i * 11) * 2.9;
    const far = (30 + luck(i * 5) * 92) * size * (out * 0.55 + p * 0.6);
    const r = (0.9 + luck(i * 9) * 2) * (1 - p);
    const [px, py] = [x + Math.cos(a) * far, y + Math.sin(a) * far + p * p * 42];
    halo(g, px, py, r * 4, outer, 0.6 * fade);
    g.fillStyle = css(core, fade); g.fill(oval(px, py, r * 1.5, r, a).path);
  }
}
