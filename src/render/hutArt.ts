import type { GameObjects } from 'phaser';
import type { ElementType, HutType } from '../sim';
import { COLORS } from './style';

/**
 * Stand-ins for the pictures of huts, drawn again every frame. Simple on purpose, but unlike any
 * lodge. They don't use pictures, so they look the same in every art set.
 */
export interface HutLook {
  /** Its foot, in the middle. */
  x: number;
  y: number;
  /** 1 on a plot, and smaller for the enemy's beside the road. */
  size: number;
  /** In seconds. Stands still in the calm version. */
  time: number;
  /** How close it is to acting, from 0 to 1. Always 1 without a timer, and for the enemy's. */
  ready: number;
  /** Just acted: from 1 down to 0. */
  pulse: number;
  /** As in `SeenHut`. */
  stage: number;
}

type Draw = (g: GameObjects.Graphics, look: HutLook) => void;

const WOOD = 0x6b4527;
const DARK = 0x2a1c14;
const HIDE = 0xe6cfa0;
const STONE = 0x8a8f98;

/** By stage, as long as the cloud is at home. */
const CLOUDS = [
  { size: 0.4, dark: 0xaebfd0, light: 0xeef6fb },
  { size: 0.72, dark: 0x7f90a8, light: 0xb9c8d8 },
  { size: 1.02, dark: 0x4c587a, light: 0x8492b0 },
  { size: 1.4, dark: 0x252c4a, light: 0x4d5a86 },
] as const;

/** Shapes measured in game pixels from the foot of the hut, before its size. */
function pen(g: GameObjects.Graphics, { x, y, size }: HutLook) {
  const at = (dx: number, dy: number): [number, number] => [x + dx * size, y + dy * size];
  return {
    line: (color: number, width: number, a: [number, number], b: [number, number]) =>
      g.lineStyle(width * size, color).lineBetween(...at(...a), ...at(...b)),
    oval: (color: number, dx: number, dy: number, w: number, h: number, alpha = 1) =>
      g.fillStyle(color, alpha).fillEllipse(...at(dx, dy), w * size, h * size),
    ring: (
      color: number,
      width: number,
      [dx, dy]: [number, number],
      w: number,
      h: number,
      alpha = 1,
    ) => g.lineStyle(width * size, color, alpha).strokeEllipse(...at(dx, dy), w * size, h * size),
    triangle: (color: number, a: [number, number], b: [number, number], c: [number, number]) =>
      g.fillStyle(color).fillTriangle(...at(...a), ...at(...b), ...at(...c)),
  };
}

export const HUT_ART: Record<HutType, Draw> = {
  /** A tall tripod with a burning bowl. */
  watchfire: (g, look) => {
    const p = pen(g, look);
    const flicker = Math.sin(look.time * 9) * 4;
    for (const foot of [-26, 0, 26]) p.line(WOOD, 7, [foot, 0], [foot * -0.2, -42]);
    p.triangle(COLORS.fire, [-20, -44], [20, -44], [flicker, -82]);
    p.triangle(0xffd35a, [-11, -44], [11, -44], [-flicker, -68]);
    p.oval(DARK, 0, -42, 52, 16);
  },
  /** Still water between stones. */
  healingPool: (g, look) => {
    const p = pen(g, look);
    p.oval(STONE, 0, -14, 100, 52);
    p.oval(COLORS.water, 0, -16, 82, 38);
    for (const i of [0, 1]) {
      const wave = (look.time * 0.5 + i / 2) % 1;
      p.ring(0xffffff, 3, [0, -16], 78 * wave, 36 * wave, 1 - wave);
    }
    p.oval(0xffffff, 0, -46, 8, 26, 0.9);
    p.oval(0xffffff, 0, -46, 26, 8, 0.9);
  },
  /** Two drums. Shortly before the beat, they shake. */
  warDrums: (g, look) => {
    const p = pen(g, look);
    const shake = look.ready > 0.9 ? Math.sin(look.time * 40) * 3 : 0;
    for (const [dx, tall] of [
      [-24, 44],
      [22, 58],
    ] as const) {
      const top = -tall - shake + look.pulse * 10;
      g.fillStyle(WOOD);
      g.fillRect(
        look.x + (dx - 20) * look.size,
        look.y + top * look.size,
        40 * look.size,
        -top * look.size,
      );
      p.oval(WOOD, dx, 0, 40, 14);
      p.oval(HIDE, dx, top, 44, 18);
      p.ring(COLORS.earth, 5, [dx, top], 44, 18);
    }
  },
  /** A pole with a claw that holds a storm cloud. It grows, darkens, and at last it crackles. */
  thunderhead: (g, look) => {
    const p = pen(g, look);
    const { stage, time } = look;
    p.oval(STONE, -18, -2, 26, 16);
    p.oval(STONE, 18, -2, 26, 16);
    p.line(WOOD, 10, [0, 0], [0, -50]);
    p.line(WOOD, 6, [0, -38], [-20, -58]);
    p.line(WOOD, 6, [0, -38], [20, -58]);
    p.line(COLORS.air, 5, [-7, -22], [7, -22]);
    // While its storm crosses the valley, the claw is empty.
    const cloud = CLOUDS[stage];
    if (cloud === undefined) return;
    const { size, dark, light } = cloud;
    const up = -72 - 12 * size + Math.sin(time * 1.3) * 3;
    const puffs = [
      [-36, 6, 52],
      [36, 6, 54],
      [-16, -10, 58],
      [20, -12, 56],
      [0, 8, 66],
    ] as const;
    for (const [color, shrink, lift] of [
      [dark, 1, 0],
      [light, 0.66, -6],
    ] as const) {
      for (const [dx, dy, wide] of puffs) {
        const w = wide * size * shrink;
        p.oval(color, dx * size, up + (dy + lift) * size, w, w * 0.72);
      }
    }
    if (stage < 3) return;
    // Small sparks, one after the other, and never a flash.
    const turn = Math.floor(time * 2.5) % 3;
    const dx = [-34, 2, 32][turn] ?? 0;
    const foot = up + 26 * size;
    p.line(0xfff0a0, 5, [dx, foot - 14], [dx - 8, foot]);
    p.line(0xfff0a0, 5, [dx - 8, foot], [dx + 5, foot + 2]);
    p.line(0xfff0a0, 5, [dx + 5, foot + 2], [dx - 3, foot + 18]);
  },
  /** A huge egg in embers. It cracks, glows and rocks more and more. */
  beastNest: (g, look) => {
    const p = pen(g, look);
    const { stage, time } = look;
    const rock = stage >= 3 ? Math.sin(time * (stage === 4 ? 26 : 9)) * (stage === 4 ? 4 : 2) : 0;
    p.oval(DARK, 0, -6, 104, 32);
    for (const dx of [-38, -16, 10, 34]) {
      const flame = 20 + stage * 3 + Math.sin(time * 7 + dx) * 4;
      p.triangle(COLORS.fire, [dx - 9, -6], [dx + 9, -6], [dx, -6 - flame]);
    }
    if (stage > 0) p.oval(0xffb04a, rock, -40, 62 + stage * 7, 80 + stage * 7, 0.12 * stage);
    // Just hatched, the new egg grows out of the embers.
    const grown = 1 - look.pulse;
    p.oval(0x5b2b22, rock, -38 * grown, 56 * grown, 74 * grown);
    p.oval(0x8c4630, rock - 5, -43 * grown, 36 * grown, 52 * grown);
    const cracks: [number, number][][] = [
      [
        [-4, -72],
        [4, -60],
        [-3, -50],
        [5, -40],
      ],
      [
        [5, -40],
        [16, -34],
        [12, -22],
        [20, -14],
      ],
      [
        [-3, -50],
        [-15, -44],
        [-10, -32],
        [-20, -24],
      ],
      [
        [4, -60],
        [16, -58],
        [20, -46],
        [26, -42],
      ],
    ];
    for (const crack of cracks.slice(0, look.pulse > 0 ? 0 : stage)) {
      crack.slice(1).forEach(([x, y], i) => {
        const [fromX, fromY] = crack[i] ?? [0, 0];
        p.line(0xffe28a, 4, [fromX + rock, fromY], [x + rock, y]);
      });
    }
  },
  /** A mossy hill that breathes. Awake, it stands up with two fists and one burning eye. */
  sleepingGiant: (g, look) => {
    const p = pen(g, look);
    const { stage, time } = look;
    const body = 0x5d5a4e;
    const moss = 0x6fa03c;
    if (stage === 0) {
      const breath = Math.sin(time * 1.6) * 3;
      p.oval(body, 0, -14, 100, 46 + breath);
      p.oval(moss, 0, -24 - breath / 2, 82, 28 + breath);
      p.line(DARK, 4, [-14, -14], [14, -14]);
      p.triangle(moss, [-30, -32], [-18, -36], [-28, -48 - breath]);
      return;
    }
    const swing = Math.sin(time * 6.3) * 12;
    p.line(body, 18, [-22, -46], [-46, -40 - swing]);
    p.line(body, 18, [22, -46], [46, -40 + swing]);
    p.oval(STONE, -46, -40 - swing, 30, 28);
    p.oval(STONE, 46, -40 + swing, 30, 28);
    p.oval(body, 0, -32, 62, 70);
    p.oval(moss, 0, -66, 54, 16);
    p.oval(DARK, 0, -48, 30, 20);
    p.oval(0xffd35a, 0, -48, 16, 14);
    p.line(DARK, 4, [-12, -24], [12, -24]);
  },
  /** A tall mirror of water in a frame of stone. When it is ready, someone looks out of it. */
  mirrorPool: (g, look) => {
    const p = pen(g, look);
    const { time, ready, pulse } = look;
    p.oval(COLORS.water, 0, -6, 96, 30, 0.8);
    p.oval(STONE, 0, -40, 62, 84);
    p.oval(0x14324f, 0, -40, 48, 70);
    p.oval(COLORS.water, 0, -40, 48, 70, 0.35 + 0.4 * ready + 0.25 * pulse);
    if (ready === 1) {
      const bob = Math.sin(time * 2) * 2;
      p.oval(0xdff3ff, 0, -52 + bob, 16, 18, 0.85);
      p.oval(0xdff3ff, 0, -28 + bob, 26, 28, 0.85);
    }
    const gleam = ((time * 0.4) % 1) * 40 - 20;
    p.line(0xffffff, 4, [gleam - 5, -30], [gleam + 5, -52]);
    for (const dx of [-36, 36]) p.triangle(STONE, [dx - 9, 2], [dx + 9, 2], [dx, -30]);
  },
  /** A huge fork with a band of wind. It snaps forward with every throw. */
  skySling: (g, look) => {
    const p = pen(g, look);
    const { time, pulse } = look;
    p.line(WOOD, 12, [0, 0], [0, -26]);
    p.line(WOOD, 10, [0, -26], [-30, -66]);
    p.line(WOOD, 10, [0, -26], [30, -66]);
    // Pulled back while it waits.
    const pull = pulse > 0 ? -70 - 20 * pulse : -34 + Math.sin(time * 2) * 3;
    p.line(COLORS.air, 6, [-30, -64], [0, pull]);
    p.line(COLORS.air, 6, [30, -64], [0, pull]);
    p.oval(HIDE, 0, pull, 24, 14);
    for (const i of [0, 1, 2]) {
      const drift = (time * 0.6 + i / 3) % 1;
      p.ring(COLORS.air, 3, [0, -6 - drift * 30], 70 * (1 - drift), 18 * (1 - drift), 1 - drift);
    }
  },
};

export const colorFor = (element: ElementType): number => COLORS[element];
