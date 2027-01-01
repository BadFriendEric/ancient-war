// The stronghold: a hall under the skull of something that was larger than anything alive. You walk in between its jaws.
import { ink, light, M, part } from './kit';
import { banner, bed, bone, bound, brazier, doorway, fang, GOLD, hem, hides, MOONLIT, type Lamp, type Now, nowAt, post, sign, stake, TRIBE, type Tribe } from './home';
import { at, brushed, type Corner, css, curve, form, type G, halo, luck, oval, type Point, shine, sprite, stroke } from './paint';
import { onStage } from './stage';

const SIDES = [-1, 1] as const;
const both = (points: readonly Corner[]): Corner[] => [...points, ...[...points].reverse().filter(([x]) => x !== 0).map(([x, y, sharp]): Corner => (sharp === true ? [-x, y, true] : [-x, y]))];

/** The great skull, seen from the front: a broad brow, deep sockets, and a long muzzle that ends above the gate. */
function beast(s: G, lamp: Lamp, tribe: Tribe): void {
  const cloth = TRIBE[tribe].cloth;
  for (const k of SIDES) {
    bone(s, [[k * 54, -214], [k * 102, -216], [k * 148, -240], [k * 160, -292], [k * 132, -334]], [42, 40, 31, 17, 1], false, 9);
    for (let i = 0; i < 4; i++) part(s, oval(k * (72 + i * 6), -217 + i * 0.5, 4, 22, k * 0.1), cloth, { drop: 1, size: 0.3 });
    // Teeth along the cheeks, in the shadow, and then the long ones in front.
    for (const [x, y, long, wide] of [[64, -150, 18, 6], [55, -138, 20, 6], [46, -126, 20, 6]] as const) fang(s, [k * x, y], k * 0.1, long, wide);
    fang(s, [k * 29, -98], -k * 0.1, 50, 9); fang(s, [k * 12, -94], 0, 20, 6);
  }
  const outline = form(both([[0, -262], [-30, -260], [-58, -242], [-84, -214], [-92, -190], [-82, -168], [-72, -148], [-54, -134], [-44, -118], [-44, -98], [-30, -86], [-12, -88], [0, -92]]));
  part(s, outline, M.BONE, { drop: 5, size: 1.5, grain: 1, turn: 1.4, paint: () => {
    for (const k of SIDES) {
      // The hollow of the cheek, and the long ridge of the nose.
      brushed(s, [[k * 96, -186], [k * 72, -160], [k * 56, -138], [k * 50, -110]], ink('#6f4440', 0.75), 26, 0.5);
      brushed(s, [[k * 30, -176], [k * 24, -150], [k * 25, -122], [k * 30, -96]], ink('#7d5146', 0.6), 15, 0.6);
      brushed(s, [[k * 66, -246], [k * 54, -232], [k * 30, -226], [k * 10, -236]], ink('#8a5c46', 0.45), 11, 0.6);
      for (const line of [[[60, -240], [50, -226], [58, -214], [48, -204]], [[50, -226], [38, -224]], [[78, -178], [68, -170], [74, -160]], [[20, -262], [14, -248], [22, -238]]] as Point[][]) { const p = line.map(([x, y]): Point => [x * k, y]); stroke(s, p, ink('#3a1c1e', 0.9), 2.2); stroke(s, p.map(([x, y]): Point => [x + 1.4, y + 1]), '#ffffff', 0.9); }
      for (let i = 0; i < 9; i++) brushed(s, [[k * (38 - i * 4), -90], [k * (37 - i * 4), -98], [k * (36 - i * 4), -104 - luck(i) * 9]], css('#2a1a2c', 0.55), 2);
    }
    brushed(s, [[-2, -256], [0, -214], [0, -160], [0, -128]], '#fffef6', 17, 0.5);
    for (let i = 0; i < 46; i++) { s.fillStyle = ink('#7c4c36', 0.14 + luck(i) * 0.24); s.fill(oval(-80 + luck(i * 3) * 160, -256 + luck(i * 7) * 150, 0.8 + luck(i * 5) * 1.8).path); }
  } });
  for (const k of SIDES) {
    const socket = form([[k * 22, -176], [k * 34, -200], [k * 58, -208], [k * 76, -194], [k * 66, -174], [k * 42, -164]]);
    s.fillStyle = css('#2a1220', 0.8); s.fill(form([[k * 16, -172], [k * 32, -206], [k * 60, -214], [k * 84, -194], [k * 70, -166], [k * 40, -156]]).path);
    s.fillStyle = '#04010a'; s.fill(socket.path);
    // A heavy brow over the eye.
    part(s, form([[k * 8, -184], [k * 20, -206], [k * 52, -226], [k * 84, -222], [k * 96, -200, true], [k * 74, -207], [k * 46, -204], [k * 26, -188], [k * 14, -170, true]]), M.BONE, { drop: 5, size: 0.8 });
    s.fillStyle = '#0d030b'; s.fill(form([[k * 3, -128, true], [k * 13, -122], [k * 16, -108], [k * 5, -104, true]]).path);
  }
  // Its owner's mark glows on the forehead.
  const mark: Point[] = tribe === 0 ? curve([[-26, -246], [-14, -232], [0, -226], [14, -232], [26, -246]], 4) : [[-28, -248], [-16, -228], [-8, -242], [0, -222], [8, -242], [16, -228], [28, -248]];
  stroke(s, mark, css(lamp.deep, 0.95), 9, false);
  s.save(); s.shadowColor = lamp.glow; s.shadowBlur = 10; stroke(s, mark, lamp.hot, 5, false); s.restore(); stroke(s, mark, lamp.core, 1.8, false);
}

function tower(s: G, k: -1 | 1): void {
  const x = k * 184;
  for (const [dx, w] of [[-20, 18], [20, 18], [0, 21]] as const) post(s, [[x + dx * 1.2, 18], [x + dx, -90], [x + dx * 0.75, -214]], [w + 3, w, w - 3], dx === 0 ? M.WOOD : M.LEATHER);
  for (const y of [-8, -58, -190]) for (let i = 0; i < 3; i++) part(s, oval(x, y + i * 5, 31 - Math.abs(y) * 0.03, 3.6, 0.05), M.ROPE, { drop: 1, size: 0.25, grain: 0 });
  // A platform of planks, held by two ribs.
  for (const d of SIDES) bone(s, [[x + d * 14, -168], [x + d * 34, -186], [x + d * 38, -212]], [10, 10, 7]);
  part(s, form([[x - 42, -212, true], [x + 42, -212, true], [x + 37, -228, true], [x - 37, -228, true]]), M.WOOD, { drop: 2, size: 0.5, turn: 0, grain: 1, paint: () => { for (let i = -3; i < 4; i++) stroke(s, [[x + i * 12, -230], [x + i * 13, -210]], ink('#1c0d12', 0.8), 1.8, false); } });
  for (const d of [-32, -11, 11, 32]) fang(s, [x + d, -211], 0, 15, 4.5);
}

function hall(s: G, tribe: Tribe): void {
  const { cloth, lamp } = TRIBE[tribe];
  for (const k of SIDES) bone(s, [[k * 70, -190], [k * 74, -268], [k * 40, -324], [k * 12, -338]], [17, 15, 9, 1], true);
  const rib = (x: number, top: number, in_: number): Point[] => [[x, 14], [x * 1.08, top * 0.5], [x * 0.86, top * 0.88], [x * in_, top]];
  hides(s, {
    m: cloth, lamp: { ...lamp, hot: GOLD.hot }, light: [0, -60, 235, 0.62],
    outline: both([[0, -276], [-50, -262], [-104, -214], [-144, -140], [-162, -60], [-166, 14, true], [0, 22]]),
    ribs: SIDES.flatMap((k) => [rib(k * 128, -210, 0.5), rib(k * 86, -248, 0.3)]),
    seams: SIDES.flatMap((k) => [[[k * 74, -236], [k * 96, -140], [k * 106, -30]] as Point[]]),
    paint: () => {
      for (const k of SIDES) { part(s, form([[k * 112, -126], [k * 138, -116], [k * 142, -84], [k * 114, -78]]), M.LEATHER, { drop: 2, size: 0.4 }); sign(s, [k * 128, -52], 12, tribe); }
      hem(s, 172, 2, 24, [ink(cloth.deep), '#f0dcae', ink(cloth.hi)]);
    },
  });
  for (const k of SIDES) {
    bone(s, [[k * 150, 18], [k * 172, -104], [k * 146, -196], [k * 88, -262], [k * 40, -296]], [24, 22, 18, 11, 1]);
    bone(s, [[k * 112, 18], [k * 128, -120], [k * 104, -214], [k * 60, -282]], [20, 18, 13, 1]);
    bound(s, [k * 160, -52], 1.5 - k * 0.1, 13); bound(s, [k * 124, -62], 1.5 - k * 0.1, 11);
  }
}

/** Your stronghold or the enemy's. About 440 wide. */
export function stronghold(g: G, tribe: Tribe, phase: number): void {
  const now: Now = nowAt(phase);
  const { cloth, lamp } = TRIBE[tribe];
  light.color = '#ffc98a';
  const flicker = 1 + now.wave(1.5) * 0.05 + now.wave(4, 2) * 0.03;
  bed(g, 205, GOLD, 0.75 * flicker);
  for (const k of SIDES) at(g, [k * 184, 18], 0, () => { halo(g, 0, 0, 90, GOLD.glow, 0.3); }, 1, 0.3);
  onStage(g, (body) => {
    sprite(body, `castle-back-${tribe}`, [-240, -346, 240, 50], (s) => { for (const k of SIDES) tower(s, k); hall(s, tribe); });
    for (const k of SIDES) {
      banner(body, [k * 184, -180], 23, 118, cloth, now.wave(0.5, k) * 7, (shift) => {
        for (const y of [-170, -84]) stroke(body, Array.from({ length: 9 }, (_, i): Point => [k * 184 - 26 + i * 6.5 + shift * (y < -100 ? 0.1 : 1.4), y + (i % 2) * 6]), '#f0dcae', 2.6, false);
        sign(body, [k * 184 + shift * 0.6, -128], 14, tribe);
      });
    }
    doorway(body, 0, 18, 52, 126, GOLD, flicker);
    sprite(body, `castle-front-${tribe}`, [-240, -346, 240, 50], (s) => {
      // The lower jaw lies open on the ground, and is the way in.
      for (const k of SIDES) { bone(s, [[k * 54, 30], [k * 82, 16], [k * 84, -24], [k * 66, -62]], [22, 25, 17, 1]); fang(s, [k * 48, 24], Math.PI + k * 0.12, 28, 7); }
      for (const [w, y] of [[46, 22], [60, 31]] as const) part(s, form([[-w, y + 9, true], [-w + 5, y, true], [w - 5, y, true], [w, y + 9, true]]), M.STONE, { drop: 2, size: 0.35 });
      beast(s, lamp, tribe);
      for (const [i, x] of [-228, -212, -196, -178, -160, -142, -124, -106, 106, 124, 142, 160, 178, 196, 212, 228].entries()) stake(s, x, 32 - Math.abs(Math.abs(x) - 166) * 0.08, 44 + luck(i) * 16, i);
      for (const k of SIDES) for (const y of [4, 12]) stroke(s, [[k * 98, y], [k * 166, y + 5], [k * 234, y]], ink(M.ROPE.base), 3.4);
    });
    // Embers deep in the sockets.
    for (const k of SIDES) {
      const [x, y] = [k * 46, -184];
      halo(body, x, y, 34, lamp.glow, 0.95 + now.wave(0.5) * 0.15);
      shine(body, form([[x - k * 13, y + 9, true], [x - k * 2, y - 3], [x + k * 17, y - 8, true], [x + k * 9, y + 4], [x - k * 3, y + 9]]), lamp.hot, lamp.glow, 12);
      body.fillStyle = lamp.core; body.fill(form([[x - k * 8, y + 6, true], [x + k, y - 1], [x + k * 11, y - 5, true], [x + k * 4, y + 3]]).path);
    }
  }, [245, 350, 245, 50], { ambient: MOONLIT, lights: [
    [0, 6, 190, '#ffb060', 0.95 * flicker], [0, -50, 90, '#ffd890', 0.6],
    ...SIDES.flatMap((k) => [[k * 184, -250, 130, '#ff9a4a', 0.95 * flicker], [k * 46, -184, 42, lamp.hot, 0.9], [k * 12, -236, 34, lamp.hot, 0.5]] as const),
  ] });
  for (const k of SIDES) brazier(g, [k * 184, -240], 1, now, k * 3 + 5);
}
