import { type GameObjects, Math as PhaserMath, type Scene } from 'phaser';
import type { DeepReadonly, PlayerView, Rules } from '../../sim';
import { drawnStyle } from '../fileArt';
import type { Point } from '../map';
import { SHAKE } from '../screenShake';
import { isCalm } from './calm';
import { FALLEN, harmOf } from './castleHarm';
import { EFFECTS, SHARPNESS } from './effectArt';
import type { Effects } from './Effects';
import { random } from './falls/body';
import { cutUp, dropStone, type Stone } from './falls/stones';

/** Just above the castles, and below everyone on the road. */
const DEPTH = 0.00001;
/** How long a castle trembles after a hit, and how far, in pixels. */
const TREMBLE = { ms: 260, by: 3, falling: 5 };
/** The part of the picture that falls apart, around its foot. */
const BOX = { left: -92, width: 184, height: 134 };
const PIECES = { columns: 8, rows: 6, heap: 34 };
/** Smoke rises this often, by how bad the damage is. */
const SMOKE_MS = [0, 1_500, 700, 380, 260];
const CRACK = { dark: 0x1d1216, light: 0xfff0d0 };

interface Wound {
  cracks: readonly (readonly (readonly [number, number])[])[];
  /** Places where the wall is broken, and how large the hole is. */
  holes: readonly (readonly [x: number, y: number, size: number])[];
  /** Stones, wood and bone that lie in front of it. */
  rubble: readonly (readonly [picture: string, x: number, y: number, size: number])[];
  fires: readonly (readonly [x: number, y: number, size: number])[];
  /** Where it breaks, for the stones that fly and the smoke afterwards. */
  at: Point;
}

/** What each stage adds, in pixels from the foot of a castle. Fits the castles of all styles. */
const WOUNDS: readonly Wound[] = [
  {
    cracks: [
      [
        [33, -86],
        [41, -73],
        [34, -62],
        [47, -49],
        [41, -36],
        [50, -24],
      ],
      [
        [34, -62],
        [25, -55],
        [28, -46],
      ],
    ],
    holes: [],
    rubble: [
      ['rubble', 62, -2, 1],
      ['wood', 47, 0, 0.7],
      ['rubble', 75, 0, 0.7],
    ],
    fires: [],
    at: { x: 40, y: -62 },
  },
  {
    cracks: [
      [
        [-32, -84],
        [-43, -70],
        [-35, -57],
        [-50, -43],
        [-43, -28],
        [-52, -14],
      ],
      [
        [-35, -57],
        [-25, -50],
        [-27, -40],
      ],
      [
        [-76, -72],
        [-66, -62],
        [-74, -50],
        [-64, -40],
      ],
    ],
    holes: [[-45, -50, 10]],
    rubble: [
      ['wood', -62, -1, 0.8],
      ['rubble', -48, -2, 1.05],
      ['bone', -77, 0, 0.7],
      ['rubble', -36, 0, 0.75],
    ],
    fires: [[-68, -26, 0.34]],
    at: { x: -46, y: -56 },
  },
  {
    cracks: [
      [
        [3, -104],
        [-7, -93],
        [5, -83],
        [-5, -72],
        [4, -63],
      ],
      [
        [76, -78],
        [64, -66],
        [74, -52],
        [63, -40],
        [71, -28],
      ],
      [
        [41, -73],
        [54, -70],
        [60, -60],
      ],
    ],
    holes: [
      [46, -46, 12],
      [-22, -84, 8],
      [68, -56, 8],
    ],
    rubble: [
      ['bone', 33, 0, 0.75],
      ['rubble', 86, -2, 1.2],
      ['wood', 68, -9, 0.9],
      ['rubble', -89, -2, 1.1],
      ['wood', -55, -9, 0.8],
    ],
    fires: [
      [40, -40, 0.36],
      [-20, -78, 0.28],
    ],
    at: { x: 30, y: -80 },
  },
];

/** From white, which changes nothing, to this colour. */
function tinted(color: number, share: number): number {
  const part = (shift: number) => Math.round(255 + (((color >> shift) & 255) - 255) * share);
  return (part(16) << 16) | (part(8) << 8) | part(0);
}

interface Castle {
  player: number;
  picture: GameObjects.Sprite;
  foot: Point;
  health: number | null;
  stage: number;
  /** Moves with the castle while it trembles. */
  damage: GameObjects.Container | null;
  sinceHit: number;
  untilSmoke: number;
  /** Once it falls apart. */
  stones: Stone[];
  /** How many clouds of dust have burst out of it while it fell. */
  clouds: number;
}

/** What happens to the two castles: they tremble, crack, burn, and in the end they fall. */
export class Castles {
  readonly #scene: Scene;
  readonly #effects: Effects;
  readonly #castles: Castle[];

  constructor(scene: Scene, pictures: readonly GameObjects.Sprite[], effects: Effects) {
    this.#scene = scene;
    this.#effects = effects;
    this.#castles = pictures.map((picture, player) => ({
      player,
      picture,
      foot: { x: picture.x, y: picture.y },
      health: null,
      stage: 0,
      damage: null,
      sinceHit: Infinity,
      untilSmoke: 0,
      stones: [],
      clouds: 0,
    }));
  }

  /** The castle that has fallen, or `null` if both stand or both fell. */
  get ruins(): Point | null {
    const fallen = this.#castles.filter(({ stage }) => stage === FALLEN);
    const [first] = fallen;
    if (first === undefined || fallen.length > 1) return null;
    return { x: first.foot.x, y: first.foot.y - 50 };
  }

  /**
   * Call every frame. `elapsed` is play time in milliseconds, and `fallen` how far a castle
   * without health has collapsed, from 0 to 1.
   */
  update(
    { own, enemy }: PlayerView,
    rules: DeepReadonly<Rules>,
    elapsed: number,
    fallen: number,
  ): void {
    for (const castle of this.#castles) {
      const { baseHealth } = castle.player === 0 ? own : enemy;
      castle.sinceHit += elapsed;
      if (castle.health !== null && baseHealth < castle.health) castle.sinceHit = 0;
      const isNew = castle.health === null;
      castle.health = baseHealth;
      const stage = harmOf(baseHealth / rules.baseHealth);
      while (castle.stage < stage) this.#break(castle, isNew);
      this.#smoke(castle, elapsed);
      if (castle.stage === FALLEN && fallen > 0) this.#collapse(castle, fallen);
      else this.#tremble(castle);
    }
  }

  #tremble(castle: Castle): void {
    const { picture, foot, damage, sinceHit, stage } = castle;
    const left = Math.max(0, 1 - sinceHit / TREMBLE.ms);
    const by = stage === FALLEN ? TREMBLE.falling : TREMBLE.by * left;
    const x = isCalm() ? 0 : Math.sin(this.#scene.time.now / 11) * by;
    picture.setX(foot.x + x);
    damage?.setX(foot.x + x);
  }

  /** One stage worse. `isQuiet` if it was like this when the match was first drawn. */
  #break(castle: Castle, isQuiet: boolean): void {
    const wound = WOUNDS[castle.stage];
    castle.stage += 1;
    const calm = isCalm();
    if (wound === undefined) {
      if (!calm) this.#scene.cameras.main.shake(700, 0.012 * SHAKE, true);
      return;
    }
    const { foot } = castle;
    castle.damage ??= this.#scene.add.container(foot.x, foot.y).setDepth(DEPTH);
    this.#draw(castle.damage, wound);
    if (isQuiet) return;
    if (!calm) this.#scene.cameras.main.shake(260, 0.006 * SHAKE, true);
    const at = { x: foot.x + wound.at.x, y: foot.y + wound.at.y };
    this.#stones(at, calm ? 4 : 14);
    this.#effects.cloud({ x: at.x, y: at.y + 10 }, 'dust', calm ? 2 : 6);
    this.#effects.cloud({ x: at.x, y: foot.y }, 'dust', calm ? 2 : 6);
  }

  #draw(damage: GameObjects.Container, { cracks, holes, rubble, fires }: Wound): void {
    const g = this.#scene.make.graphics({ lineJoin: 'round' }, false);
    for (const [x, y, size] of holes) {
      const points = Array.from({ length: 9 }, (_, i) => {
        const angle = (i / 9) * Math.PI * 2;
        const far = size * (i % 2 === 0 ? 1 : 0.62 + (i % 3) * 0.1);
        return new PhaserMath.Vector2(x + Math.cos(angle) * far, y + Math.sin(angle) * far * 1.1);
      });
      g.fillStyle(CRACK.dark).fillPoints(points, true);
      g.lineStyle(1.5, CRACK.light, 0.45).strokePoints(points, true, true);
    }
    // A light edge beside each crack makes it look deep.
    for (const [width, color, alpha, shift] of [
      [3, CRACK.light, 0.4, 1.5],
      [3.5, CRACK.dark, 1, 0],
    ] as const) {
      for (const crack of cracks) {
        g.lineStyle(width, color, alpha).beginPath();
        crack.forEach(([x, y], i) => (i === 0 ? g.moveTo(x + shift, y) : g.lineTo(x + shift, y)));
        g.strokePath();
      }
    }
    damage.add(g);
    rubble.forEach(([picture, x, y, size], i) => {
      damage.add(
        this.#scene.make
          .image({ x, y, key: EFFECTS, frame: picture }, false)
          .setScale(size / SHARPNESS)
          .setAngle(i * 47 - 30),
      );
    });
    for (const [x, y, size] of fires) {
      const fire = this.#scene.make
        .image({ x, y, key: EFFECTS, frame: 'fire-bloom2' }, false)
        .setScale(size / SHARPNESS);
      // Flickers by leaning and stretching, so that it needs no other pictures.
      this.#scene.tweens.add({
        targets: fire,
        scaleY: fire.scaleY * 1.3,
        scaleX: fire.scaleX * 0.85,
        duration: 240 + Math.abs(x) * 3,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      damage.add(fire);
    }
  }

  #smoke(castle: Castle, elapsed: number): void {
    const { stage, foot } = castle;
    if (stage === 0) return;
    castle.untilSmoke -= elapsed;
    if (castle.untilSmoke > 0) return;
    castle.untilSmoke = (SMOKE_MS[stage] ?? 0) * random(0.7, 1.3) * (isCalm() ? 2 : 1);
    const wounds = WOUNDS.slice(0, stage);
    const { at } = wounds[Math.floor(random(0, wounds.length - 0.01))] ?? { at: { x: 0, y: 0 } };
    this.#effects.pieces.add({
      picture: 'smoke',
      x: foot.x + at.x + random(-6, 6),
      y: foot.y + (castle.stones.length > 0 ? -16 : at.y),
      vx: random(4, 16),
      vy: random(-48, -30),
      life: random(1_300, 1_900),
      from: 0.25,
      to: 0.65 + stage * 0.12,
      alpha: 0.5,
      fadesAfter: 0.25,
      angle: random(0, 360),
    });
  }

  #stones({ x, y }: Point, count: number): void {
    for (let i = 0; i < count; i++) {
      this.#effects.pieces.add({
        picture: ['rubble', 'wood', 'rubble', 'bone'][i % 4] ?? 'wood',
        x: x + random(-12, 12),
        y: y + random(-12, 12),
        vx: random(-150, 150),
        vy: random(-260, -60),
        gravity: 820,
        life: random(520, 820),
        from: random(0.7, 1.5),
        to: 0.7,
        angle: random(0, 360),
        spin: random(-600, 600),
        fadesAfter: 0.8,
      });
    }
  }

  #collapse(castle: Castle, fallen: number): void {
    const { picture, foot, damage } = castle;
    if (castle.stones.length === 0) {
      picture.setX(foot.x).setVisible(false);
      damage?.setVisible(false);
      const box = { ...BOX, left: foot.x + BOX.left };
      castle.stones = cutUp(this.#scene, picture, foot, box, PIECES);
    }
    const { ruin } = drawnStyle()?.night ?? { ruin: 0xffffff };
    // At night, its fires go out while it falls.
    const dark = PhaserMath.Clamp(fallen * 1.4 - 0.2, 0, 1);
    for (const stone of castle.stones) {
      dropStone(stone, fallen, 0);
      stone.image.setTint(tinted(ruin, dark));
    }
    // Dust bursts out along its foot, again and again, from the middle outwards.
    const most = isCalm() ? 3 : 7;
    while (castle.clouds < fallen * most) {
      const far = (castle.clouds / most) * 80;
      for (const side of [-1, 1]) {
        this.#effects.cloud({ x: foot.x + side * far, y: foot.y + 4 }, 'dust', isCalm() ? 1 : 5);
      }
      if (!isCalm()) this.#stones({ x: foot.x + random(-50, 50), y: foot.y - 40 }, 5);
      castle.clouds += 1;
    }
  }
}
