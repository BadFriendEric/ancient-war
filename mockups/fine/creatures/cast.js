// Everyone of the second step, as the page shows them now.
import { calmHealer, POUR } from './healer.js';
import { DRAFTS, hound } from './others.js';
import { greatRam } from './ram.js';

export const OTHERS = [
  { id: 'hound', name: 'Ash Hounds', draw: hound, stride: 290, seconds: { idle: 2, walk: 0.52, arrive: 0.7, attack: 1, fall: 1.3 }, room: [190, 220, 260, 40], ring: 1, moves: { walk: 'Running', arrive: 'Arriving', attack: 'Biting', fall: 'Falling' } },
  { id: 'healer', name: 'Spirit Healer', draw: calmHealer, stride: 130, seconds: { idle: 2, walk: 1.3, settle: 0.8, attack: 2, fall: 2.4 }, room: [150, 320, 220, 30], ring: 1.1, pour: POUR, moves: { walk: 'Gliding', settle: 'Arriving', attack: 'Healing', fall: 'Falling' } },
  { id: 'ram', name: 'Moss Ram', draw: greatRam, stride: 107, seconds: { idle: 2, walk: 1.25, push: 0.9, attack: 2, fall: 2.8 }, room: [220, 350, 345, 130], ring: 2.1, moves: { walk: 'Walking', push: 'Pushing through', attack: 'Ramming', fall: 'Falling' } },
];
export const ALL_OTHERS = [...OTHERS, ...DRAFTS];
