// The beast from the nest: a lava beast as large as a hut, with plates like the shell that it came from, and the top of its
// egg still on its head. It moves as it did in version 2.
import { clamp, lerp } from '../draw';
import { beastLeg, bent, drain, type LegPlan } from './beasts';
import { bump, ripple, span, spray } from './hutKit';
import { cracks, LAMPS, sign, TRIBE, type Tribe } from './home';
import { ink, light, M, type Material, part } from './kit';
import { type Build, ease, type Joints } from './motion';
import { angle, at, between, brushed, type Corner, css, curve, form, type G, halo, inside, luck, mix, nth, oval, plus, type Point, ribbon, shine, sprite, stroke, TAU, turned } from './paint';
import type { Character, Moment } from './record';
import { onStage } from './stage';
import { SHELL } from './strangeHuts';
import { type Tongue, TONES, tongues } from './tones';

/** How far one round of its walk goes, in the units of its drawing. */
export const BEAST_STRIDE = 148;
const CRUST: Material = { hi: '#e0885c', base: '#743a38', low: '#43202c', deep: '#170912' };
const PLATE: Material = { hi: '#ffb07a', base: '#a4553f', low: '#5c2a34', deep: '#1c0a14' };

// ---------- How it moves ----------

interface Stance { back: Point; pitch: number; up: number; down: number; jaw: number; nod: number; feet: Readonly<Record<'nearHind' | 'farHind' | 'nearFront' | 'farFront', Point>> }
function stance(action: string, phase: number): Stance {
  const [isWalk, isBlow, falls] = [action === 'walk', action === 'attack', action === 'fall'];
  const beat = (k = 0) => Math.sin(phase * TAU * (action === 'idle' ? 1 : 2) + k);
  // When it falls, it rears up, hangs in the air, and crashes onto its belly.
  const down = falls ? span(phase, 0.46, 0.68) ** 2 : 0;
  const up = falls ? ease(span(phase, 0, 0.3)) * 1.08 - down * 1.16 : !isBlow ? 0 : phase < 0.34 ? ease(phase / 0.34) : phase < 0.46 ? 1 - span(phase, 0.34, 0.46) ** 2 * 1.12 : -0.12 * (1 - ease(span(phase, 0.5, 0.9)));
  const lunge = !isBlow ? 0 : phase < 0.34 ? -18 * ease(phase / 0.34) : phase < 0.46 ? lerp(-18, 34, span(phase, 0.34, 0.46)) : 34 * (1 - ease(span(phase, 0.6, 1)));
  const jaw = falls ? 0.14 + ease(span(phase, 0, 0.2)) * 0.8 * (1 - span(phase, 0.6, 1) * 0.9) : isBlow ? clamp(0.16 + bump(phase, 0.08, 0.6) * 1) : 0.18 + 0.05 * beat();
  const bob = isWalk ? (1 - Math.cos(phase * TAU * 2)) * 2.5 : beat() * 2;
  const swing = (k: number): Point => { const p = (phase + k) % 1; const a = BEAST_STRIDE / 4; return !isWalk ? [0, 0] : p < 0.5 ? [lerp(a, -a, p * 2), 0] : [lerp(-a, a, ease(p * 2 - 1)), -28 * Math.sin((p * 2 - 1) * Math.PI)]; };
  const foot = (front: boolean, far: boolean): Point => {
    const rest = (front ? 74 : -66) + (far ? 26 : 0) + lunge * 0.3 + down * (front ? 62 : -26);
    const [x, y] = swing((front ? 0.25 : 0) + (far ? 0.5 : 0));
    return front && up > 0 ? [rest + 34 * up, -10 - 118 * up + (far ? 12 : 0) * up] : [rest + x, -10 + y];
  };
  return {
    back: [-66 + lunge, -96 - bob + down * 56], pitch: -up * 0.62 + (isWalk ? Math.sin(phase * TAU * 2 + 0.6) * 0.02 : 0), up, down, jaw,
    nod: isWalk ? Math.sin(phase * TAU * 2) * 0.03 : isBlow ? bump(phase, 0.36, 0.7) * 0.22 : falls ? down * 0.2 : beat(1) * 0.02,
    feet: { nearHind: foot(false, false), farHind: foot(false, true), nearFront: foot(true, false), farFront: foot(true, true) },
  };
}
const onBody = ({ back, pitch }: Stance) => (x: number, y: number): Point => plus(back, turned([x, y], pitch));

const BUILD: Build = { leg: 84, foot: 30, ankle: 10, torso: 60, shoulders: 150, hips: 130, arm: 40, neck: 10, head: 1, thick: 1.9 };
function jointsAt(action: string, phase: number): Joints {
  const s = stance(action, phase); const on = onBody(s);
  const leg = ([x, y]: Point) => ({ from: s.back, joint: s.back, end: [x, y] as Point, roll: 0 });
  const arm = { from: s.back, joint: s.back, end: s.back };
  const neck = on(148, -44); const grip = { at: neck, turn: s.pitch * 0.4 + s.nod };
  return {
    hip: on(66, -6), chest: on(34, -86), neck, lean: s.pitch, hipLean: s.pitch, head: s.pitch * 0.4 + s.nod, yaw: 1, near: arm, far: arm, nearGrip: grip, farGrip: grip,
    nearLeg: leg(s.feet.nearHind), farLeg: leg(s.feet.farHind), others: [leg(s.feet.farFront), leg(s.feet.nearFront)],
  };
}

// ---------- Body ----------

const HIND: LegPlan = { long: 82, heel: 26, side: -1, back: 0.36, upper: [[-0.44, 12, 12], [-0.28, 30, 29], [0, 35, 33], [0.5, 25, 22], [1.06, 13, 14]], lower: [[-0.12, 14, 15], [0.3, 17, 14], [0.7, 12, 11], [1.06, 10.5, 10.5]], heelRows: [[-0.16, 11, 12], [0.5, 11, 11], [1.1, 13, 13]] };
const FRONT: LegPlan = { long: 86, heel: 20, side: 1, back: -0.12, upper: [[-0.5, 12, 12], [-0.3, 30, 30], [0, 36, 34], [0.5, 25, 24], [1.06, 15, 15]], lower: [[-0.12, 15, 15], [0.3, 19, 17], [0.7, 15, 14], [1.06, 12, 12]], heelRows: [[-0.16, 12, 12], [0.5, 12, 12], [1.1, 14, 14]] };
function paw(s: G): void {
  for (const x of [-6, 9, 23]) part(s, form([[x - 7, -4, true], [x + 6, -6], [x + 17, 9, true], [x + 4, 9]]), M.BONE, { drop: 1.5, size: 0.4 });
  part(s, form([[-22, 9, true], [-22, -8], [-4, -19], [14, -12], [25, 0], [22, 7], [8, 4], [4, 9], [-6, 6], [-10, 10]]), PLATE, { drop: 3, size: 0.7, paint: () => { for (const x of [-10, 4, 16]) brushed(s, [[x - 3, -16], [x + 1, -6], [x + 2, 6]], ink(PLATE.deep, 0.5), 3, 0.5); } });
}
function leg(g: G, from: Point, foot: Point, plan: LegPlan, far: boolean, lit: number): void {
  const l = bent(from, foot, plan);
  beastLeg(g, l, plan, CRUST, far);
  // Slabs of cooled lava on its thigh and its shin, and heat between them.
  if (!far) {
    at(g, between(l.from, l.knee, 0.42), angle(l.from, l.knee) - Math.PI / 2, () => { sprite(g, 'beast-slab', [-30, -36, 30, 36], (s) => { part(s, form([[-20, -24, true], [6, -30], [24, -12, true], [20, 16], [0, 30, true], [-20, 14]]), PLATE, { drop: 4, size: 0.9, paint: () => { for (let i = 0; i < 7; i++) brushed(s, [[-18 + i * 6, -26], [-14 + i * 5, 0], [-8 + i * 3, 26]], ink(i % 2 === 0 ? PLATE.deep : PLATE.hi, 0.35), 3.4, 0.7); } }); }); });
    if (lit > 0) { g.save(); g.globalAlpha *= lit; cracks(g, [[plus(l.knee, [-7, -4]), plus(l.knee, [4, 6]), between(l.knee, l.heel, 0.45), plus(l.heel, [-2, -2])]], LAMPS.fire, 2.8); g.restore(); }
  }
  at(g, [foot[0], foot[1]], clamp(-foot[1] / 300) * 0.8, () => { sprite(g, 'beast-paw', [-34, -28, 50, 20], paw); });
  if (far) { g.save(); g.globalCompositeOperation = 'source-atop'; halo(g, ...foot, 40, '#08040e', 0.5); g.restore(); }
}
/** Its trunk, seen from the side: heavy shoulders, and a belly full of embers. */
function trunk(s: G): void {
  part(s, form([[-38, -6], [-32, -44], [6, -64], [62, -92], [122, -102], [164, -76], [172, -28], [148, 22], [108, 34], [60, 26], [22, 24], [-20, 28]]), CRUST, { drop: 0, size: 2, turn: 0.4, paint: () => {
    // Small plates lie over each other like tiles, from its tail to its neck.
    for (let row = 0; row < 7; row++) for (let i = 0; i < 13; i++) {
      const [x, y] = [182 - i * 18 - (row % 2) * 9, -104 + row * 19 + i * 3.2]; const tone = clamp(0.72 - row * 0.11 + (luck(row * 13 + i) - 0.5) * 0.3);
      s.fillStyle = ink('#12060c', 0.7); s.fill(form([[x + 9, y - 10], [x + 8, y + 9], [x - 14, y + 4, true]]).path);
      s.fillStyle = css(mix('#4a2230', '#c8704c', tone), 0.9); s.fill(form([[x + 8, y - 9], [x + 7, y + 6], [x - 11, y + 2, true]]).path);
      brushed(s, [[x + 5, y - 7], [x - 4, y - 3], [x - 10, y + 1]], css('#ffc090', 0.15 + tone * 0.5), 1.8, 0.7);
    }
    s.save(); s.globalCompositeOperation = 'screen'; halo(s, 62, 34, 92, '#ff5a14', 0.95); halo(s, 62, 34, 50, '#ffae3c', 0.6); s.restore();
    for (let i = 0; i < 7; i++) brushed(s, [[-6 + i * 24, 34], [4 + i * 24, 14], [0 + i * 25, -6]], css('#14060e', 0.8), 6, 0.6);
  } });
}
const RIFTS: readonly (readonly Point[])[] = [[[14, -44], [30, -24], [20, -8], [38, 8]], [[74, -76], [66, -46], [86, -26], [74, 0]], [[122, -84], [130, -54], [116, -32], [132, -8]], [[30, -24], [56, -18]], [[86, -26], [108, -20]]];

// ---------- Head ----------

function jaw(s: G): void {
  for (const [x, l] of [[36, 15], [50, 17], [64, 19], [78, 27]] as const) part(s, form([[x - 6, 6, true], [x + 6, 6, true], [x + 3, 6 - l, true]]), M.BONE, { drop: 1.5, size: 0.4 });
  part(s, form([[-18, -6], [10, 0], [46, 4], [84, -2], [92, 6, true], [82, 20], [50, 28], [6, 28], [-16, 18]]), CRUST, { drop: 0, size: 1, paint: () => { for (let i = 0; i < 6; i++) brushed(s, [[2 + i * 14, 26], [6 + i * 14, 16], [4 + i * 14, 8]], ink(CRUST.deep, 0.6), 4, 0.6); } });
  for (const x of [18, 42, 66]) part(s, form([[x - 7, 22, true], [x + 7, 22, true], [x + 1, 36, true]]), PLATE, { drop: 1.5, size: 0.35 });
}
function face(s: G): void {
  for (const [x, l] of [[36, 17], [50, 16], [64, 18], [76, 20], [92, 29]] as const) part(s, form([[x - 6.4, -10, true], [x + 6.4, -10, true], [x - 1, -10 + l, true]]), M.BONE, { drop: 1.5, size: 0.4 });
  part(s, form([[-36, 14], [-42, -28], [-22, -60], [18, -68], [44, -58], [60, -50, true], [84, -48], [104, -36], [112, -18, true], [104, -6], [82, -4], [44, -6], [20, 2], [4, 20], [-16, 24]]), CRUST, { drop: 5, size: 1.4, turn: 0.2, paint: () => {
    for (let i = 0; i < 50; i++) { const [x, y] = [-40 + luck(i * 3) * 110, -62 + luck(i * 5) * 80]; brushed(s, [[x + 8, y - 3], [x, y], [x - 9, y + 4]], ink(i % 2 === 0 ? CRUST.hi : CRUST.deep, 0.55), 4, 0.8); }
    brushed(s, [[38, -50], [70, -42], [104, -28]], ink(CRUST.hi, 0.9), 9, 0.6);
    brushed(s, [[22, -10], [60, -14], [100, -10]], ink('#14060e', 0.7), 5, 0.5);
    for (const x of [58, 68, 78]) brushed(s, [[x, -42], [x + 5, -30], [x + 1, -20]], ink(CRUST.deep, 0.75), 3.4, 0.6);
  } });
  // Nostril, and a ridge of thorns on its snout.
  s.fillStyle = '#0c0408'; s.fill(form([[90, -32, true], [101, -29], [97, -22], [88, -25]]).path);
  for (const [x, y, h] of [[62, -50, 13], [76, -48, 15], [91, -43, 19]] as const) part(s, form([[x - 7, y + 4, true], [x - 3, y - h, true], [x + 7, y + 5, true]]), PLATE, { drop: 1.5, size: 0.4 });
  s.fillStyle = '#0c0408'; s.fill(form([[10, -38, true], [32, -46], [54, -32, true], [38, -20], [18, -22]]).path);
}
function horn(s: G, line: readonly Point[], widths: readonly number[]): void {
  part(s, ribbon(line, widths, 12), M.BONE, { drop: 4, size: 1, paint: () => { const all = curve(line, 12); brushed(s, all.slice(-12), ink('#33202a', 0.9), 16, 0.3); for (let i = 3; i < all.length - 12; i += 3) { const [a, b] = [nth(all, i), nth(all, i + 1)]; at(s, a, angle(a, b), () => { brushed(s, [[1.5, -14], [-1.5, 0], [1.5, 14]], ink('#7a4c34', 0.7), 2.4); }); } } });
}
/** The top of its egg, like a helmet that is too small. */
function helmet(s: G): void {
  const edge: Corner[] = [[-38, 4, true], [-34, -20], [-14, -42], [10, -44], [34, -26], [40, 2, true], [28, -6, true], [19, 9, true], [6, -4, true], [-6, 11, true], [-18, -3, true], [-28, 9, true]];
  part(s, form(edge), SHELL, { drop: 5, size: 0.9, paint: () => { for (let row = 0; row < 4; row++) for (let i = -3; i < 4; i++) { const [x, y] = [i * 15 + (row % 2) * 7.5, -42 + row * 14]; const tone = clamp(0.8 + x / 110 - row * 0.1); s.fillStyle = ink('#12060e', 0.9); s.fill(form([[x - 9, y - 3], [x, y - 7], [x + 9, y - 3], [x, y + 15, true]]).path); s.fillStyle = css(mix('#5a2c38', '#cc7454', tone)); s.fill(form([[x - 7.4, y - 3], [x, y - 7], [x + 7.4, y - 3], [x, y + 11, true]]).path); } } });
  stroke(s, [[-38, 4], [-28, 9], [-18, -3], [-6, 11], [6, -4], [19, 9], [28, -6], [40, 2]], ink('#ffe0c0'), 2.4, false);
}
function head(g: G, now: Moment, s: Stance, tribe: Tribe, alive: number): void {
  const { lamp } = TRIBE[tribe];
  const a = now.phase * TAU * (now.action === 'idle' ? 2 : 1);
  sprite(g, 'beast-horn-far', [-80, -130, 20, 0], (o) => { horn(o, [[-14, -40], [-46, -54], [-58, -84], [-40, -114]], [25, 22, 15, 1]); });
  at(g, [6, 6], s.jaw * 0.62, () => { sprite(g, 'beast-jaw', [-30, -30, 104, 46], jaw); });
  // A throat full of fire.
  const heat = clamp((s.jaw - 0.25) / 0.6) * alive;
  const gap = s.jaw * 40;
  g.fillStyle = css(mix('#2a0810', '#ff5014', heat)); g.fill(form([[2, -6], [50, -10], [66, -6], [54, 2 + gap * 0.6], [30, 8 + gap * 0.6], [4, 10]]).path);
  if (heat > 0) {
    halo(g, 50, 6, 84 * heat, '#ff9a2c', 0.9 * heat);
    tongues(g, [0, 1, 2].map((i): Tongue => ({ root: [14, i * 7 - 2], turn: 0.1 + i * 0.22, long: (60 + i * 8) * heat, wide: 22 * heat, sway: a + i * 2 })), TONES.fire);
  }
  sprite(g, 'beast-face', [-50, -76, 122, 30], face);
  if (alive > 0.02) { g.save(); g.globalAlpha *= alive; cracks(g, [[[-30, -22], [-14, -8], [-22, 10]], [[-14, -8], [4, -14]], [[62, -32], [70, -20], [82, -16]]], LAMPS.fire, 2.6);
    halo(g, 34, -32, 40, lamp.glow, 1);
    for (const [k, color, blur] of [[1.2, lamp.glow, 12], [0.85, lamp.hot, 6], [0.44, lamp.core, 0]] as const) shine(g, form([[34 - 14 * k, -33 - 6 * k, true], [34 + 15 * k, -32 + 2 * k, true], [34 + 5 * k, -32 + 8 * k, true], [34 - 10 * k, -32 + 5 * k, true]]), color, lamp.glow, blur);
    g.restore(); }
  sprite(g, 'beast-brow', [-10, -70, 76, -20], (o) => { part(o, form([[-2, -48, true], [26, -62], [64, -38, true], [56, -32], [30, -45], [6, -38]]), PLATE, { drop: 4, size: 0.7 }); });
  at(g, [2, -58], -0.14, () => { sprite(g, 'beast-helmet', [-46, -52, 48, 18], helmet); });
  sprite(g, 'beast-horn', [-50, -150, 46, -30], (o) => { horn(o, [[-8, -48], [-30, -82], [-20, -118], [16, -140]], [27, 23, 16, 1]); });
}

// ---------- All of it ----------

const AREA = [330, 400, 330, 50] as const;
export const nestBeast = (tribe: Tribe): Character => ({
  build: BUILD, poseAt: () => { throw new Error('The beast has joints of its own'); }, jointsAt, fires: [], chains: {},
  tips: (j) => (j.others ?? []).map(({ end }) => plus(end, [12, -6])),
  draw: (g, now) => {
    const { action, phase } = now;
    const s = stance(action, phase); const on = onBody(s);
    const falls = action === 'fall';
    // Its fire goes out when it lies on the ground.
    const alive = falls ? 1 - ease(span(phase, 0.62, 1)) : 1;
    const a = phase * TAU * (action === 'idle' ? 2 : 1);
    light.color = '#ffb070';
    halo(g, on(60, 0)[0], -90, 130, '#ff5a14', 0.4 * alive);
    at(g, [on(50, 0)[0], 2], 0, () => { halo(g, 0, 0, 170, '#ff6a1c', 0.5 * alive); }, 1, 0.22);
    const sway = (k: number): number => now.wave(action === 'idle' ? 0.5 : 1, k) * 5 * alive;
    const tail: Point[] = [on(-10, -6), on(-62, -14 + sway(0)), on(-104, -44 + sway(1) * 1.8 + s.down * 24), on(-130, -94 + sway(2) * 2.4 + s.down * 60)];
    const end = nth(tail, 3);
    onStage(g, (body) => {
      leg(body, on(14, 4), s.feet.farHind, HIND, true, alive);
      leg(body, on(128, 2), s.feet.farFront, FRONT, true, alive);
      // Its tail ends in fire.
      if (alive > 0.05) { halo(body, ...end, 60, '#ff6a1c', 0.7 * alive); tongues(body, Array.from({ length: 5 }, (_, i): Tongue => ({ root: plus(end, [0, 6]), turn: -2.5 + i * 0.36, long: (i === 2 ? 84 : 56) * alive, wide: 27, bend: 0.3, sway: a + i * 1.9 })), TONES.fire); }
      part(body, ribbon(tail, [56, 38, 24, 11], 10), CRUST, { drop: 0, size: 1.1, paint: () => { const all = curve(tail, 10); for (let i = 1; i < all.length - 1; i += 2) { const p = nth(all, i); at(body, p, angle(p, nth(all, i + 1)), () => { brushed(body, [[2, -28], [-4, 0], [2, 28]], ink(CRUST.deep, 0.75), 4, 0.5); }); } } });
      const line = curve(tail, 10);
      for (const i of [7, 13, 19, 25]) { const p = nth(line, i); at(body, p, angle(p, nth(line, i + 1)), () => { const r = 15 - i * 0.28; part(body, form([[-r * 0.8, r * 1.3, true], [r * 0.5, r * 2.5, true], [r * 0.9, r * 1.1, true]]), PLATE, { drop: 2, size: 0.5 }); }); }
      // Fire along its back, behind the plates.
      if (alive > 0.05) tongues(body, Array.from({ length: 10 }, (_, i): Tongue => { const k = i / 9; return { root: on(-16 + k * 158, -42 - Math.sin(k * 2.2) * 46), turn: -Math.PI / 2 - 0.62 + s.pitch * 0.5, long: (60 + (i % 3) * 22 + Math.sin(k * Math.PI) * 24) * alive, wide: 36, bend: 0.34, sway: a + i * 2.3 }; }), TONES.fire);
      at(body, s.back, s.pitch, () => {
        sprite(body, 'beast-trunk', [-50, -116, 184, 46], trunk);
        if (alive > 0.02) { body.save(); body.globalAlpha *= alive; cracks(body, RIFTS, LAMPS.fire, 3.6 + now.wave(1) * 0.4); body.restore(); }
        sprite(body, 'beast-plates', [-60, -160, 190, 0], (o) => { for (const [x, y, k, turn] of [[-20, -44, 0.86, -0.62], [14, -66, 1.1, -0.46], [54, -86, 1.34, -0.34], [98, -102, 1.5, -0.1], [140, -92, 1.16, 0.28]] as const) at(o, [x, y], turn, () => { part(o, form([[-21, 16, true], [-19, -12], [-4, -40, true], [17, -14], [21, 14, true], [0, 22]]), PLATE, { drop: 4, size: 0.8, paint: () => { for (const q of [-10, 0, 10]) brushed(o, [[-4, -38], [q * 0.8, -12], [q * 1.3, 20]], ink(q === 0 ? PLATE.hi : PLATE.deep, 0.6), 3, 0.7); halo(o, 0, 24, 26, '#ff5a14', 0.55); } }); }, k); });
      });
      leg(body, on(2, 4), s.feet.nearHind, HIND, false, alive);
      leg(body, on(122, 0), s.feet.nearFront, FRONT, false, alive);
      // The cloth of whoever hatched it.
      const { cloth, mark } = TRIBE[tribe];
      const band = ribbon([on(116, -98), on(146, -52), on(144, 14)], [24, 30, 22]);
      part(body, band, cloth, { drop: 5, size: 0.8 });
      inside(body, band, () => { for (const d of [-8, 8]) brushed(body, [on(118 + d, -98), on(147 + d, -52), on(144 + d, 14)], ink(mark), 2.4, 0.05); });
      const flap = now.wave(action === 'idle' ? 0.5 : 1) * 3;
      const bib: Corner[] = tribe === 0 ? [[22, 30], [10 + flap, 56], [-4 + flap, 62], [-18 + flap, 52], [-26, 28]] : [[24, 34, true], [14 + flap, 60, true], [6 + flap, 44, true], [-4 + flap, 72, true], [-12 + flap, 44, true], [-22 + flap, 58, true], [-28, 30, true]];
      at(body, on(140, -2), s.pitch * 0.6, () => {
        part(body, form([[-28, -22], [0, -28], [26, -24], ...bib]), cloth, { drop: 5, size: 0.9, paint: () => { for (const x of [-16, 0, 16]) brushed(body, [[x, -26], [x, 10], [x + flap, 60]], ink(cloth.deep, 0.5), 6, 0.6); brushed(body, [[-30, 30], [0, 38], [28, 31]], ink(mark), 3, 0.1); } });
        sign(body, [-1, 5], 15, tribe);
      });
      at(body, on(148, -44), s.pitch * 0.4 + s.nod, () => { head(body, now, s, tribe, alive); }, 1.06);
      // At the end only cold stone is left.
      if (alive < 1) { drain(body, (1 - alive) * 0.85); body.save(); body.globalCompositeOperation = 'source-atop'; body.fillStyle = css('#1a1c30', 0.45 * (1 - alive)); body.fillRect(-330, -400, 660, 460); body.restore(); }
    }, AREA);
    for (let i = 0; i < 12; i++) { const [k, n] = now.cycle(1, i / 12); const p = on(-30 + luck(i * 3 + n) * 180, -60); g.fillStyle = css(i % 3 === 0 ? '#fff3c4' : '#ff9a3a', (1 - k * k) * alive); g.fill(oval(p[0] - k * 36, p[1] - k * 120, 3.2 * (1 - k * 0.6)).path); }
    // The ground breaks where it lands.
    const hit = action === 'attack' ? span(phase, 0.45, 0.78) : falls ? span(phase, 0.62, 1) : 0;
    if (hit <= 0 || hit >= 1) return;
    const spot: Point = [falls ? 50 : 112, -2];
    ripple(g, spot, 24 + hit * (falls ? 150 : 96), falls ? '#c8b8a8' : '#ffc04a', 16 * (1 - hit), 1 - hit, 0.24);
    if (falls) for (let i = 0; i < 16; i++) { const d = ((i - 7.5) / 7.5) * (60 + hit * 130); halo(g, spot[0] + d, -6 - luck(i) * 26 * hit, 16 + hit * 22, '#8a7468', 0.6 * (1 - hit)); }
    else spray(g, spot, hit, 165, 24, TONES.fire, -2.95, -0.2, 15);
  },
});
