// The champion, the gatherers and the Stormcaller in version 2. They stand, move and carry the same as in version 1.
import { type ChampionForm, type ElementType, FORM_ELEMENTS } from '../../../sim';
import { clamp, type Limb, reach } from '../draw';
import { type Build, BUILDS, FOUR, TRIBES, type Tribe } from '../drawFigure';
import { boltPoints, STORM_STRIKE } from '../evolving';
import { type Action, type Figure, type GathererAction, GATHERING, kneelingPose, type Pose, poseOf } from '../poses';
import { between, blob, BONE, both, Brush, CLOTHS, type Color, curve, DARK, disc, furry, LEATHER, mix, OLD_BONE, type Point, poly, TAU, tube, WOOD } from './brush';
import { drawGreatLance, drawLightningSpear, drawTideStaff } from './forms';
import { cloud } from './parts';
import { drawFineCaster } from './units';

const { fire: FIRE, earth: EARTH } = CLOTHS;

interface Body {
  pose: Pose;
  b: Build;
  hip: Point;
  local: (x: number, y: number) => Point;
  chest: Point;
  near: Limb;
  far: Limb;
  legs: readonly [near: Limb, far: Limb];
}

function bodyOf(type: Figure, pose: Pose): Body {
  const b = BUILDS[type];
  const { lean } = pose;
  const hip: Point = [pose.x * b.leg * 0.9, -b.leg * pose.crouch - b.foot * 0.35];
  const local = (x: number, y: number): Point => [hip[0] + x * Math.cos(lean) - y * Math.sin(lean), hip[1] + x * Math.sin(lean) + y * Math.cos(lean)];
  const chest = local(0, -b.torso * 0.84);
  const arm = (side: number, [x, y]: Point, bend: number) => reach(local(side * b.shoulders * 0.42, -b.torso * 0.84), [chest[0] + x * b.arm, chest[1] + y * b.arm], b.arm * 0.5, bend);
  const leg = (side: number, foot: number, lift: number) => reach(local(side * b.hips * 0.26, -2), [hip[0] * 0.55 + foot * b.leg * 0.72, lift * b.leg - b.foot * 0.35], b.leg * 0.52, -1);
  return {
    pose, b, hip, local, chest,
    near: arm(-1, pose.near, pose.near[1] < -0.3 ? -1 : 1),
    far: arm(1, pose.far, pose.far[1] < -0.5 ? -1 : 1),
    legs: [leg(-1, pose.feet[0], pose.lift[0]), leg(1, pose.feet[1], pose.lift[1])],
  };
}

const shaded = (isFar: boolean, color: Color): Color => (isFar ? mix(color, '#241035', 0.38) : color);

/** How far cloth hangs behind, from where the neck was a moment ago. */
function dragOf(type: Figure, { local, b }: Body, action: GathererAction, phase: number): Point {
  const then = action === 'attack' ? Math.max(0, phase - 0.09) : (phase + 0.91) % 1;
  const old = bodyOf(type, poseOf(type, action, then, 0));
  const [now, was] = [local(0, -b.torso), old.local(0, -b.torso)];
  return [clamp((was[0] - now[0]) * 1.1 + (action === 'walk' ? -13 : 0), -46, 30), clamp((was[1] - now[1]) * 0.9, -26, 22)];
}

const swayOf = (time: number, action: Action) => (k: number) => Math.sin(time * TAU * (action === 'idle' ? 0.5 : 1) + k) * 4;

// ---------- The champion ----------

/** The hide of its beast. Dark, so that its bone and light stand out. */
const HIDE = { light: '#7d4f8c', main: '#5d3970', mid: '#472a5a', dark: '#331d47', deep: '#231333' };

/** Champion and beast are one. It falls to its knees, with `phase` from 0 to 1. `tribe` 0 is yours, with blue light, and 1 the enemy's, with red. */
export function drawFineChampion(g: CanvasRenderingContext2D, doing: Action | 'fall', phase: number, tribe: Tribe, relic: ChampionForm | null = null): void {
  const falls = doing === 'fall';
  const action = falls ? 'idle' : doing;
  const time = phase * (action === 'idle' ? 2 : 1);
  const pose = falls ? kneelingPose(phase) : poseOf('champion', action, phase, time);
  const body = bodyOf('champion', pose);
  const { b, hip, local, chest, near, far, legs } = body;
  const { torso: h, shoulders: sw, hips: hw, limb: w } = b;
  const { lean } = pose;
  const brush = new Brush(g);
  const [hot, warm, deep] = TRIBES[tribe];
  const glow = TRIBES[tribe];
  // Its cape settles on the ground behind it.
  const [dx, dy]: Point = falls ? [-6 * phase, -46 * phase] : dragOf('champion', body, action, phase);
  const sway = swayOf(time, action);

  const arm = ({ from, joint, end }: Limb, isFar: boolean) => {
    const on = (k: number) => between(joint, end, k);
    brush.fill(tube([from, joint, end], [w * 1.5, w * 1.2, w * 0.95]), shaded(isFar, HIDE.mid), { size: 0.7 });
    // Fur along the lower arm, and a cuff of bone.
    const [p, q] = [on(0.05), on(0.8)];
    const [ox, oy] = [(q[1] - p[1]) * 0.24, -(q[0] - p[0]) * 0.24];
    brush.fill(furry([[p[0] - ox, p[1] - oy], [q[0] - ox * 0.8, q[1] - oy * 0.8], [q[0] + ox * 0.8, q[1] + oy * 0.8], [p[0] + ox, p[1] + oy]], 7, [0, 0.2], 2), shaded(isFar, HIDE.main), { size: 0.6 });
    brush.fill(tube([on(0.5), on(0.72)], [w * 1.7, w * 1.5]), shaded(isFar, BONE), { to: shaded(isFar, OLD_BONE), axis: [...on(0.5), ...on(0.8)], size: 0.4 });
    brush.stroke([on(0.54), on(0.68)], isFar ? deep : warm, 4);
    brush.fill(disc(...end, b.hand * 1.15), shaded(isFar, HIDE.deep), { size: 0.5 });
  };
  const leg = ({ from, joint, end }: Limb, isFar: boolean) => {
    const f = b.foot * 1.08;
    const [x, y] = end;
    const on = (k: number) => between(joint, end, k);
    brush.fill(tube([from, joint, end], [w * 1.75, w * 1.25, w * 0.9]), shaded(isFar, HIDE.dark), { size: 0.7 });
    brush.fill(blob([[x - f * 0.55, y + f * 0.33], [x - f * 0.55, y - f * 0.4], [x + f * 0.1, y - f * 0.5], [x + f * 0.9, y - f * 0.08], [x + f * 0.92, y + f * 0.33]]), shaded(isFar, HIDE.mid), { size: 0.6 });
    for (const k of [0.42, 0.7, 0.95]) brush.fang(x + f * k, y, 3.4, 9, 0.4, isFar ? '#a89a9a' : BONE);
    for (const [k, color] of [[0.36, FIRE.main], [0.52, CLOTHS.air.main], [0.68, EARTH.main], [0.84, CLOTHS.water.main]] as const) brush.fill(tube([on(k), on(k + 0.05)], [w * 1.35, w * 1.25]), shaded(isFar, color), { size: 0.35 });
  };
  const staff = () => {
    if (relic === 'magmaGolem') return;
    if (relic === 'mammothRider' || relic === 'thunderbird') {
      const power = action === 'attack' ? Math.sin(phase * Math.PI) : 0;
      brush.at(near.end, pose.nearTurn, () => { (relic === 'thunderbird' ? drawLightningSpear : drawGreatLance)(brush, time, power); }, 1.08);
      return;
    }
    if (relic === 'tideShaman') {
      brush.at(near.end, pose.nearTurn + Math.PI / 2, () => { drawTideStaff(brush, time, action === 'attack' ? Math.sin(phase * Math.PI) : 0); }, 0.8);
      return;
    }
    brush.at(near.end, pose.nearTurn, () => {
      brush.fill(tube([[-66, 0], [0, 0], [68, 0]], [7, 9, 10]), WOOD, { size: 0.5 });
      for (const x of [-44, 26, 34, 42]) brush.fill(tube([[x, -6], [x + 2, 6]], [5, 5]), x < 0 ? deep : '#e0b064', { size: 0.35 });
      brush.fang(-66, 0, 6, 20, 0);
      brush.halo(104, 0, 48, 0.6, warm);
      for (const s of [-1, 1]) brush.horn([[58, s * 3], [76, s * 32], [110, s * 38], [122, s * 14]], [15, 15, 11, 2], { rings: 2 });
      brush.fill(blob([[54, -8], [74, -10], [84, 0], [74, 10], [54, 8]], 6), BONE, { size: 0.5 });
      // The four elements circle a light of the tribe.
      brush.light(disc(102, 0, 9), deep);
      brush.light(disc(102, 0, 6), hot);
      FOUR.forEach((name, i) => {
        const a = (time + i / 4) * TAU;
        const [x, y]: Point = [102 + Math.cos(a) * 15, Math.sin(a) * 17];
        brush.light(disc(x, y, 8), CLOTHS[name].glow[2]);
        brush.light(disc(x, y, 5.6), CLOTHS[name].glow[1]);
        brush.light(disc(x - 1.5, y - 1.5, 2.2), '#ffffff');
      });
    });
  };
  /** Fire instead of a staff: both hands burn, and flare up in a blow. */
  const burningFist = ([x, y]: Point, k: number) => {
    const flare = action === 'attack' ? 1 + 0.45 * Math.sin(phase * Math.PI) : 1;
    brush.fire(x, y + 22, 54 * flare, 92 * flare, time + k, -dx * 0.3, { light: 0.75, sparks: 2 });
    brush.fill(blob([[x - 24, y + 6], [x - 18, y - 18], [x + 10, y - 22], [x + 25, y - 2], [x + 16, y + 20], [x - 12, y + 22]], 7), '#4a3a42', { size: 0.5 });
    brush.crack([[x - 14, y - 6], [x, y + 2], [x + 14, y - 6]], 8, FIRE.glow);
  };
  const trail = () => {
    const p = clamp((phase - 0.36) / 0.3);
    if (p <= 0 || p >= 1) return;
    const power = Math.sin(p * Math.PI) ** 0.7;
    // Where the staff really was, in four colours.
    (relic === null ? FOUR : [FORM_ELEMENTS[relic], FORM_ELEMENTS[relic]]).forEach((name, i) => {
      const path = Array.from({ length: 10 }, (_, n): Point => {
        const then = Math.max(0, phase - (n / 9) * 0.16);
        const old = bodyOf('champion', poseOf('champion', 'attack', then, 0));
        const [a, long] = [old.pose.nearTurn, 116 - i * 13];
        return [old.near.end[0] + Math.cos(a) * long, old.near.end[1] + Math.sin(a) * long];
      });
      const wide = (k: number) => path.map((_, n) => Math.max(0.5, k * power * Math.sin(Math.PI * (0.1 + 0.9 * (n / 9)) ** 0.6)));
      brush.light(tube(path, wide(18)), CLOTHS[name].glow[2]);
      brush.light(tube(path, wide(10)), CLOTHS[name].glow[1]);
    });
  };
  const cape = () => {
    FOUR.forEach((name, i) => {
      const x = sw * (-0.42 + i * 0.2);
      const c = CLOTHS[name];
      const k = 1 - i * 0.12;
      const path: Point[] = [[x * 0.6, -h + 8], [x - 22 + sway(i) + dx * 0.4 * k, -h * 0.35], [x - 34 + i * 3 + sway(i + 1) + dx * 0.9 * k, b.leg * 0.35 + dy * 0.6], [x - 50 + i * 6 + sway(i + 2) * 1.8 + dx * 1.4 * k, b.leg * 0.74 + (i % 2) * 8 + dy]];
      brush.fill(tube(path, [16, 22, 24, 4]), c.main, {
        to: c.dark, axis: [...(path[0] as Point), ...(path[3] as Point)], size: 0.7,
        inside: () => {
          brush.stroke(curve(path), c.light, 2.6, 0.6);
          for (const n of [9, 12, 15]) { const [px, py] = curve(path)[n] as Point; brush.stroke([[px - 12, py - 4], [px, py + 3], [px + 12, py - 4]], c.light, 3, 0.9); }
        },
      });
    });
  };
  const torso = () => {
    brush.fill(blob([[-hw * 0.5, 2], [-hw * 0.46, -h * 0.34], [-sw * 0.48, -h * 0.8], [-sw * 0.24, -h], [sw * 0.26, -h], [sw * 0.5, -h * 0.8], [hw * 0.52, -h * 0.34], [hw * 0.55, 2]], 7), HIDE.mid, {
      to: HIDE.deep, axis: [0, -h, 0, 0],
      // Ribs of light over the chest.
      inside: () => { for (const k of [0.32, 0.46, 0.6]) both((s) => { brush.crack([[s * 3, -h * k], [s * sw * 0.2, -h * (k + 0.05)], [s * sw * 0.34, -h * (k + 0.14)]], 5, glow); }); },
    });
    [[-17, 'fire', 38], [17, 'water', 36], [-8.5, 'air', 33], [9, 'earth', 32]].forEach(([x, name, long], i) => {
      const c = CLOTHS[name as ElementType];
      const [px, down] = [Number(x), Number(long)];
      const s = dx * 0.35 + sway(i) * 0.7 - lean * 12;
      brush.fill(blob([[px - 7, -4], [px + 7, -4], [px + 8 + s * 0.7, down * 0.6], [px + s * 1.2, down * 1.12], [px - 7.5 + s * 0.7, down * 0.62]], 8), c.main, { to: c.dark, axis: [0, 0, 0, down], size: 0.5 });
    });
    brush.fill(blob([[-9, -4], [9, -4], [9, 26], [0, 46 + sway(2)], [-8, 27]], 8), HIDE.main, { size: 0.6 });
    brush.stroke([[-3, 14], [3, 20], [-2, 26], [3, 32]], warm, 3.4);
    brush.fill(tube([[-hw * 0.6, -5], [0, -1], [hw * 0.62, -5]], [12, 13, 12]), LEATHER, { size: 0.5 });
    brush.fill(disc(2, -1, 9, 8.5), '#f2c14a', { size: 0.5 });
    brush.light(disc(2, -1, 4), hot);
    // A collar of fur with claws in it.
    const ruff = (wide: number, top: number, long: number, color: string, to: string) => {
      brush.fill(furry([[-wide, top + 16], [-wide * 0.86, top - 4], [-wide * 0.4, top - 14], [wide * 0.4, top - 14], [wide * 0.86, top - 4], [wide, top + 16], [wide * 0.5, top + 26], [0, top + 32], [-wide * 0.5, top + 26]], long, [dx * 0.012, 0.6], 3), color, { to, axis: [0, top - 14, 0, top + 40], size: 0.8 });
    };
    ruff(sw * 0.76, -h * 0.86, 11, HIDE.main, HIDE.dark);
    ruff(sw * 0.56, -h * 0.98, 9, HIDE.light, HIDE.main);
    brush.stroke(curve([[-sw * 0.44, -h * 0.94], [0, -h * 0.62], [sw * 0.46, -h * 0.94]]), '#e0b064', 3.6);
    for (const q of [-0.26, -0.13, 0, 0.13, 0.26]) brush.fang(q * sw + 1, -h * (0.68 + Math.abs(q) * 0.7), 3.6, 13 - Math.abs(q) * 14, 0);
  };

  g.save();
  g.scale(b.scale, b.scale);
  brush.at(hip, lean, cape);
  if (action === 'attack') trail();
  arm(far, true);
  if (relic === 'magmaGolem') burningFist(far.end, 0.5);
  leg(legs[1], true);
  leg(legs[0], false);
  brush.at(hip, lean, torso);
  brush.at(local(sw * 0.05, -h * 0.95), lean * 0.45 + pose.head, () => { beastHead(brush, pose, sway, tribe, [dx, dy]); }, 1.22);
  staff();
  arm(near, false);
  if (relic === 'magmaGolem') burningFist(near.end, 0);
  // A pauldron of bone over the near shoulder.
  brush.at(between(chest, near.from, 0.9), lean, () => {
    brush.fill(blob([[-20, 8], [-19, -10], [0, -20], [17, -9], [15, 7], [0, 2]], 7), BONE, { to: OLD_BONE, axis: [0, -20, 0, 8], size: 0.6 });
    brush.crack([[-11, -4], [-3, -10], [4, -5], [10, -8]], 5, glow);
  });
  g.restore();
}

/** Light burns inside its skull, and its jaws open for a roar when it attacks. */
export function beastHead(brush: Brush, { action, phase }: Pick<Pose, 'action' | 'phase'>, sway: (k: number) => number, tribe: Tribe, [dx, dy]: Point): void {
  const glow = TRIBES[tribe];
  const [hot, warm, deep] = glow;
  const attacking = action === 'attack' ? Math.sin(clamp((phase - 0.06) / 0.84) * Math.PI) : 0;
  const roar = 0.14 + 0.86 * Math.sqrt(attacking);
  // A crown of antlers that carries all four elements.
  ([[-1, 'earth', 'fire'], [1, 'water', 'air']] as const).forEach(([side, low, high]) => {
    const at = (x: number, y: number): Point => [4 + side * x, y];
    brush.horn([at(38, -88), at(66, -96), at(76, -120)], [13, 11, 2.5], { rings: 0 });
    brush.horn([at(12, -58), at(42, -86), at(34, -118), at(50, -140)], [21, 17, 12, 3], { rings: 3 });
    brush.horn([at(36, -112), at(22, -126), at(24, -140)], [9, 7, 1.5], { rings: 0 });
    for (const [x, y, name] of [[50, -141, high], [77, -121, low]] as const) {
      const c = CLOTHS[name];
      brush.halo(...at(x, y), 26, 0.6, c.halo);
      brush.light(disc(...at(x, y), 10.5), c.glow[2]);
      brush.light(disc(...at(x, y), 7.4), c.glow[1]);
      brush.light(disc(at(x, y)[0] - 2, y - 2.4, 3), '#ffffff');
    }
  });
  // A wild mane, in three layers.
  for (const [count, from, size, color, dark] of [[8, 1.62, 1.08, HIDE.dark, HIDE.deep], [7, 1.8, 0.86, HIDE.main, HIDE.dark], [6, 1.95, 0.62, HIDE.light, HIDE.main]] as const) {
    for (let i = 0; i < count; i++) {
      const a = from + i * (2.5 / count);
      const long = (62 + (i % 2) * 15) * size + sway(i);
      const tip: Point = [-6 + Math.cos(a) * long + dx * 0.4 * size, -22 + Math.sin(a) * long + dy * 0.3];
      brush.fill(tube([[-4, -30], [-4 + Math.cos(a) * long * 0.55, -26 + Math.sin(a) * long * 0.52], tip], [32 * size, 26 * size, 1.5]), color, { to: dark, axis: [-4, -30, ...tip], size: 0.6 });
    }
  }
  // The throat, full of light, and the lower jaw.
  brush.light(blob([[-6, -30], [20, -30], [50, -18], [50, -4 + roar * 16], [26, 4 + roar * 20], [0, 0]], 7), mix(deep, DARK, 0.72 - roar * 0.55));
  if (roar > 0.4) {
    brush.halo(26, -6 + roar * 6, 40, 0.6 * roar, warm);
    brush.light(blob([[4, -22], [34, -20], [38, roar * 6], [18, 6 + roar * 8]], 7), warm);
    brush.light(blob([[10, -18], [28, -17], [30, roar * 3], [18, 2 + roar * 5]], 7), hot);
  }
  const bony = (path: Path2D, inside?: () => void) => { brush.fill(path, BONE, { to: OLD_BONE, axis: [10, -78, 0, 8], shade: 0.32, size: 0.8, ...(inside === undefined ? {} : { inside }) }); };
  brush.at([-4, -14], roar * 0.5, () => {
    for (const [x, long] of [[24, 13], [38, 12], [54, 20]] as const) brush.at([x, 6], Math.PI, () => { brush.fang(0, 0, 5, long, -0.2); });
    bony(blob([[-6, -10], [8, -3], [32, 5], [58, 2], [70, -3], [66, 12], [42, 19], [12, 16], [-6, 6]], 7), () => { brush.stroke(curve([[4, 6], [30, 13], [58, 9]]), '#a87c52', 2, 0.7); });
  });
  for (const [x, y, w, long] of [[24, -23, 5, 13], [36, -20, 5.4, 15], [48, -18, 5, 12], [66, -16, 6.4, 24]] as const) brush.fang(x, y, w, long, -0.2);
  bony(blob([[-24, -30], [-22, -58], [-4, -76], [24, -74], [44, -58], [62, -41], [82, -30], [79, -15], [56, -16], [34, -22], [12, -20], [2, -10], [-10, -12]], 8), () => {
    brush.light(blob([[-16, -14], [10, -28], [40, -30], [70, -24], [70, -8], [20, -10]], 7), OLD_BONE);
    for (const p of [[[46, -52], [52, -42], [48, -36]], [[56, -42], [60, -34]], [[-4, -30], [6, -26], [4, -16]]] as Point[][]) brush.stroke(p, '#a87c52', 2, 0.8);
  });
  brush.light(blob([[2, -44], [20, -53], [41, -41], [32, -28], [12, -30]], 6), DARK);
  brush.light(blob([[65, -31], [75, -26], [71, -20], [63, -24]], 6), DARK);
  // One burning eye under a heavy brow.
  brush.halo(21, -39, 30, 0.7, warm);
  for (const [k, color] of [[1.25, deep], [0.88, warm], [0.45, hot]] as const) brush.light(poly([[21 - 12 * k, -39 - 8 * k], [21 + 13 * k, -39 + 2 * k], [21 + 5 * k, -39 + 8 * k], [21 - 9 * k, -39 + 5 * k]]), color);
  bony(poly([[-3, -53], [22, -61], [48, -42], [41, -37], [20, -49], [2, -45]]));
  // War paint: smooth for you, jagged for the enemy.
  const paint: Point[] = tribe === 0 ? [[-16, -38], [-15, -52], [-9, -61], [2, -67], [16, -68]] : [[-20, -40], [-9, -46], [-17, -54], [-4, -57], [-7, -69], [6, -63], [16, -72]];
  brush.crack(tribe === 0 ? curve(paint) : paint, 8.5, glow);
  for (const x of [52, 60]) brush.crack([[x, -47 + (x - 52) * 0.8], [x + 3, -38 + (x - 52) * 0.6]], 5, glow);
}

// ---------- Gatherers ----------

/** Small and friendly. They wear no bone, because they don't fight. `phase` runs from 0 up to 1. */
export function drawFineGatherer(g: CanvasRenderingContext2D, element: ElementType, action: GathererAction, phase: number): void {
  const time = action === 'walk' ? phase : phase * 2;
  const pose = poseOf('gatherer', action, phase, time);
  const body = bodyOf('gatherer', pose);
  const { b, hip, local, near, far, legs } = body;
  const { torso: h, shoulders: sw, hips: hw, limb: w } = b;
  const brush = new Brush(g);
  const c = CLOTHS[element];
  const pale = element === 'air';
  const trim = pale ? '#f0b45a' : '#ffe2a8';
  const { lean } = pose;
  const [dx] = dragOf('gatherer', body, action, phase);
  const sway = swayOf(time, 'walk');

  const arm = ({ from, joint, end }: Limb, isFar: boolean) => {
    brush.fill(tube([from, joint, end], [w * 1.3, w * 1.15, w * 0.95]), shaded(isFar, c.mid), { size: 0.6 });
    brush.fill(tube([between(joint, end, 0.55), between(joint, end, 0.75)], [w * 1.35, w * 1.3]), shaded(isFar, trim), { size: 0.35 });
    brush.fill(disc(...end, b.hand * 1.1), shaded(isFar, '#a86f48'), { size: 0.5 });
  };
  const leg = ({ from, joint, end }: Limb, isFar: boolean) => {
    const f = b.foot;
    const [x, y] = end;
    brush.fill(tube([from, joint, end], [w * 1.4, w * 1.2, w]), shaded(isFar, '#6a5268'), { size: 0.6 });
    brush.fill(blob([[x - f * 0.52, y + f * 0.35], [x - f * 0.56, y - f * 0.46], [x + f * 0.1, y - f * 0.5], [x + f * 0.86, y - f * 0.05], [x + f * 0.9, y + f * 0.35]]), shaded(isFar, '#a06a45'), { size: 0.5 });
    brush.fill(tube([between(joint, end, 0.6), between(joint, end, 0.72)], [w * 1.3, w * 1.25]), shaded(isFar, trim), { size: 0.3 });
  };
  const basket = () => {
    const weave: Point[] = [[-sw * 1.02, -h * 0.96], [-sw * 0.3, -h * 1.04], [-sw * 0.2, -2], [-sw * 0.82, 4]];
    for (const [x, y, r] of [[-0.84, 1.02, 9], [-0.62, 1.16, 10], [-0.4, 1.06, 9], [-0.6, 1.0, 9]] as const) {
      brush.halo(sw * x, -h * y, r * 2, 0.35, c.halo);
      brush.light(disc(sw * x, -h * y, r), c.glow[2]);
      brush.light(disc(sw * x - 1, -h * y - 1.5, r * 0.74), c.glow[1]);
      brush.light(disc(sw * x - 2.4, -h * y - 3.4, r * 0.3), '#ffffff');
    }
    brush.fill(blob(weave, 7), '#c9974f', {
      to: '#8a5a34', axis: [0, -h, 0, 0], size: 0.7,
      inside: () => {
        for (let i = 0; i < 5; i++) for (let n = 0; n < 6; n++) if ((i + n) % 2 === 0) brush.stroke([[-sw * 1.1 + n * 7, -h * 0.84 + i * 9], [-sw * 1.1 + n * 7 + 5, -h * 0.84 + i * 9 - 1]], '#7c4f2e', 3, 0.7);
      },
    });
    brush.stroke([[-sw * 0.98, -h * 0.94], [-sw * 0.62, -h * 0.9], [-sw * 0.3, -h * 1]], '#e6bd77', 6);
  };
  const tunic = () => {
    brush.fill(blob([[-hw * 0.52, 2], [-hw * 0.5, -h * 0.34], [-sw * 0.48, -h * 0.8], [-sw * 0.24, -h], [sw * 0.26, -h], [sw * 0.5, -h * 0.8], [hw * 0.54, -h * 0.34], [hw * 0.56, 2]], 7), c.mid, { to: c.dark, axis: [0, -h, 0, 0], size: 0.8 });
    [-13, 13, -4.5, 5].forEach((x, i) => {
      const s = dx * 0.3 + sway(i) * 0.6 - lean * 12;
      brush.fill(blob([[x - 7, -4], [x + 7, -4], [x + 8 + s * 0.6, 15], [x + s, 27], [x - 8 + s * 0.6, 16]], 7), i < 2 ? c.dark : c.main, { size: 0.5 });
    });
    brush.fill(tube([[-hw * 0.58, -5], [0, -1], [hw * 0.6, -5]], [9, 10, 9]), LEATHER, { size: 0.5 });
    // A round cape with a sewn hem.
    const s = sw * 0.72;
    brush.fill(blob([[-s, -h * 0.52], [-s * 0.96, -h * 0.9], [-sw * 0.3, -h * 1.12], [sw * 0.3, -h * 1.12], [s * 0.92, -h * 0.9], [s * 0.92, -h * 0.54], [0, -h * 0.4 + sway(0) * 0.4]], 7), c.main, { to: c.mid, axis: [0, -h * 1.1, 0, -h * 0.4], size: 0.7, inside: () => { brush.stroke(curve([[-s * 1.02, -h * 0.6], [0, -h * 0.5 + sway(0) * 0.4], [s, -h * 0.62]]), trim, 3.4); } });
  };
  const head = () => {
    // Round ears.
    ([[-14, -50], [14, -54]] as const).forEach(([x, y], i) => {
      const ex = x + sway(i) * 0.3 + dx * 0.15;
      brush.fill(disc(ex, y - 6, 12, 14), i === 1 ? c.main : c.mid, { size: 0.5 });
      brush.light(disc(ex + 1, y - 5, 6.5, 8), i === 1 ? c.dark : c.deep);
    });
    brush.fill(blob([[-22, 4], [-32, -28], [-20, -54], [6, -60], [32, -48], [38, -30], [32, -6], [10, 7]], 7), c.main, {
      to: c.mid, axis: [8, -60, -20, 4],
      inside: () => {
        brush.stroke(curve([[-8, -56], [-21, -32], [-16, 3]]), c.dark, 2.4, 0.6);
        // A patch, and stitches.
        brush.light(poly([[-6, -54], [6, -58], [9, -47], [-3, -44]]), c.light);
        for (const [x, y] of [[-6, -49], [2, -58], [10, -52], [3, -44]] as const) brush.stroke([[x - 2.4, y - 1], [x + 2.4, y + 1]], trim, 2);
      },
    });
    brush.light(blob([[-14, -4], [-13, -28], [6, -38], [28, -33], [31, -13], [15, 3]], 7), DARK);
    for (const x of [3, 22]) {
      brush.halo(x, -18, 15, 0.45, c.halo);
      brush.light(disc(x, -18, 6.6, 8.4), pale ? '#6fd6cc' : c.glow[2]);
      brush.light(disc(x + 0.5, -18.4, 5.2, 6.8), c.glow[1]);
      brush.light(disc(x + 1.6, -20, 2.8, 3.6), '#ffffff');
    }
  };
  const holding = action === 'attack' && phase > GATHERING.dig && phase < GATHERING.fling;
  const scoop = () => {
    brush.at(near.end, pose.nearTurn, () => {
      brush.fill(tube([[-24, 0], [14, 0], [46, 0]], [6.5, 7.5, 7.5]), WOOD, { size: 0.4 });
      if (holding) lump(58, -9, 13);
      brush.fill(blob([[40, -6], [58, -5], [80, -10], [72, 11], [52, 14], [42, 7]], 7), '#8d8a92', { to: '#54505e', axis: [58, -8, 60, 14], size: 0.5 });
      brush.fill(tube([[38, -5], [40, 6]], [6, 6]), trim, { size: 0.3 });
    });
  };
  const lump = (x: number, y: number, r: number) => {
    brush.light(disc(x, y, r), c.glow[2]);
    brush.light(disc(x - r * 0.08, y - r * 0.12, r * 0.76), c.glow[1]);
    brush.light(disc(x - r * 0.25, y - r * 0.32, r * 0.32), '#ffffff');
  };
  /** What it digs up: it sprays from the ground, and flies into the basket. */
  const harvest = () => {
    const { dig, fling, caught } = GATHERING;
    const spray = (phase - dig + 0.02) / 0.24;
    if (spray > 0 && spray < 1) for (let i = 0; i < 8; i++) {
      const [out, up] = [(i - 3) * 11, 34 + ((i * 17) % 23)];
      brush.light(disc(78 + out * spray, -4 - up * 4 * spray * (1 - spray), 6.5 * (1 - spray * 0.7)), c.glow[i % 3 === 0 ? 0 : i % 3 === 1 ? 1 : 2]);
    }
    const fly = (phase - fling) / (caught - fling);
    if (fly < 0 || fly > 1) return;
    const [x, y] = near.end;
    const tip: Point = [x + Math.cos(pose.nearTurn) * 58, y + Math.sin(pose.nearTurn) * 58];
    const into = local(-sw * 0.6, -h * 1.1);
    const at = (k: number): Point => [tip[0] + (into[0] - tip[0]) * k, tip[1] + (into[1] - tip[1]) * k - Math.sin(k * Math.PI) * 26];
    for (const back of [0.24, 0.12]) if (fly > back) brush.light(disc(...at(fly - back), 6 - back * 12), c.glow[1]);
    lump(...at(fly), 13 - fly * 3);
  };

  g.save();
  g.scale(b.scale, b.scale);
  brush.at(hip, lean, basket);
  const waves = action === 'wave';
  if (!waves) arm(far, true);
  leg(legs[1], true);
  leg(legs[0], false);
  brush.at(hip, lean, tunic);
  brush.at(local(sw * 0.05, -h * 0.95), lean * 0.45 + pose.head, head, 1.45);
  // In front of the large hood, and further out than an arm reaches, so that it is seen at this size.
  if (waves) arm(wavingArm(far.from, phase), false);
  scoop();
  arm(near, false);
  if (action === 'attack') harvest();
  g.restore();
}

/** Up beside the head, twice from side to side. */
function wavingArm(from: Point, phase: number): Limb {
  const turn = -0.85 + Math.sin(phase * TAU * 2) * 0.42;
  const at = (far: number, angle: number): Point => [from[0] + Math.cos(angle) * far, from[1] + Math.sin(angle) * far];
  return { from, joint: at(44, turn * 0.5), end: at(84, turn) };
}

// ---------- The Stormcaller ----------

/** Lightning made of Fire and Air. The same seed always gives the same shape. */
export function bolt(brush: Brush, from: Point, to: Point, width: number, seed: number): void {
  const points = boltPoints(from, to, seed);
  brush.stroke(points, '#ff7a1c', width * 1.7, 0.35);
  brush.stroke(points, FIRE.glow[2], width);
  brush.stroke(points, FIRE.glow[1], width * 0.62);
  brush.stroke(points, '#fffbea', width * 0.28);
  const n = Math.floor(points.length / 2);
  const [x, y] = points[n] as Point;
  const side = seed % 2 ? 1 : -1;
  const branch: Point[] = [[x, y], [x + side * width * 1.8, y + width * 1.2], [x + side * width * 1.6, y + width * 3], [x + side * width * 3, y + width * 4.4]];
  brush.stroke(branch, FIRE.glow[2], width * 0.6);
  brush.stroke(branch, '#fff0b0', width * 0.26);
}

/** Rides a small thundercloud. `attack` is the share of an attack, or null while it rests. */
export function drawFineStormcaller(g: CanvasRenderingContext2D, attack: number | null, time: number): void {
  const brush = new Brush(g);
  const eased = (t: number) => 1 - (1 - clamp(t)) ** 3;
  const raise = attack === null ? 0 : attack < STORM_STRIKE ? eased(attack / STORM_STRIKE) : clamp(1 - (attack - STORM_STRIKE) / 0.12);
  const push = attack === null || attack < STORM_STRIKE ? 0 : clamp(1 - (attack - STORM_STRIKE) / 0.4);
  const rest = poseOf('ranged', 'idle', (time / 2) % 1, time);
  const move = (from: Point, up: Point, down: Point): Point => [from[0] + (up[0] - from[0]) * raise + (down[0] - from[0]) * push, from[1] + (up[1] - from[1]) * raise + (down[1] - from[1]) * push];
  const pose: Pose = {
    ...rest,
    action: 'attack',
    phase: 0.8,
    angry: attack !== null && attack > 0.12 && attack < 0.8,
    near: move(rest.near, [0.15, -0.95], [0.95, -0.1]),
    far: move(rest.far, [0.5, -0.9], [0.95, 0.1]),
    lean: rest.lean - raise * 0.14 + push * 0.22,
  };
  const float = -34 + Math.sin(time * Math.PI) * 6;
  cloud(brush, [-4, float + 6], 1.3, time, 0.5);
  brush.at([0, float], 0, () => { drawFineCaster(brush, pose, time); });
  const { near, far } = bodyOf('ranged', pose);
  const power = Math.max(raise, push * 0.6);
  // Light gathers between its hands before it strikes.
  if (power > 0.1) {
    const [a, z]: [Point, Point] = [[near.end[0], near.end[1] + float], [far.end[0], far.end[1] + float]];
    for (const [x, y] of [a, z]) { brush.halo(x, y, 46 * power, 0.8, '#ffd070'); brush.light(disc(x, y, 12 * power), FIRE.glow[1]); brush.light(disc(x, y, 7 * power), '#ffffff'); }
    if (raise > 0.3) {
      // They feed a ball of lightning over its head.
      const ball: Point = [between(a, z, 0.5)[0] + 14, -292 + float * 0.6];
      const seed = Math.floor(time * 10);
      bolt(brush, a, ball, 6 * raise, seed);
      bolt(brush, z, ball, 6 * raise, seed + 1);
      brush.halo(...ball, 74 * raise, 0.8, '#ffc050');
      brush.fire(ball[0], ball[1] + 24 * raise, 40 * raise, 40 * raise, time * 2, 0, { sparks: 0, light: 0 });
      brush.light(disc(...ball, 17 * raise), FIRE.glow[1]);
      brush.light(disc(...ball, 11 * raise), '#ffffff');
    }
  }
  cloud(brush, [6, float + 20], 1.12, time + 0.5, 0.18);
  // Small bolts run through the cloud, more of them just before the blow.
  const beat = Math.floor(time * 4) % 8;
  if (beat % 3 === 0 || raise > 0.3) bolt(brush, [-34 + beat * 8, float + 14], [-40 + beat * 9, float + 52], 5, beat);
  if (raise > 0.3) bolt(brush, [34, float + 16], [44, float + 50], 6, beat + 3);
}
