// Every movement of the special units, and how many pictures each one gets. Everything happens in whole seconds, so that
// flames and cloth join up again at the end of a round.
import type { SpecialType } from '../../../../sim';
import type { Movement } from '../../../bake';
import type { Tribe } from '../../drawFigure';
import type { GiftLook } from '../wearing';
import { drawHawk } from './hawk';
import { drawHealer } from './healer';
import { drawHound } from './hound';
import { drawRam } from './ram';

type Draw<Move extends string> = (g: CanvasRenderingContext2D, move: Move, t: number, time: number, tribe: Tribe, gift: GiftLook | null) => void;

/** What happens once has to reach its last pose, and what repeats must not show it twice. */
const ONCE = ['fall', 'land', 'fly'];

const all = <Move extends string>(draw: Draw<Move>, list: Readonly<Record<Move, readonly [count: number, seconds: number]>>) => (tribe: Tribe, gift: GiftLook | null): Movement[] =>
  (Object.keys(list) as Move[]).map((name) => {
    const [count, seconds] = list[name];
    return { name, count, paint: (g, phase) => { draw(g, name, ONCE.includes(name) ? Math.min(0.999, (phase * count) / (count - 1)) : phase, phase * seconds, tribe, gift); } };
  });

/** `stride` is how far one round of the walk goes, in the units of the drawing. */
export const SPECIAL_ART: Readonly<Record<SpecialType, { stride: number; movements: (tribe: Tribe, gift: GiftLook | null) => Movement[] }>> = {
  ashHound: { stride: 290, movements: all(drawHound, { idle: [20, 2], walk: [16, 1], attack: [22, 1], cheer: [8, 1], fall: [14, 1] }) },
  spiritHealer: { stride: 130, movements: all(drawHealer, { idle: [20, 2], walk: [16, 2], attack: [24, 2], cheer: [8, 1], fall: [18, 2] }) },
  hawkRider: { stride: 150, movements: all(drawHawk, { idle: [16, 2], walk: [16, 1], fly: [20, 1], land: [8, 1], attack: [22, 1], cheer: [8, 1], fall: [14, 1] }) },
  ramBearer: { stride: 107, movements: all(drawRam, { idle: [16, 2], walk: [18, 2], push: [14, 2], attack: [24, 2], cheer: [8, 1], fall: [18, 2] }) },
};
