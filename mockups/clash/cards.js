// The three choices of the first version, as they were when this mockup was made. The game has
// other powers now, so nothing here comes from it.
const KIND_NAMES = { active: 'Ability', passive: 'Always on', wildCard: 'Wild card, once' };
const POWER_INFO = {
  heavyStrike: { name: 'Heavy Strike', color: '#f08a3c', effect: '160 damage', summary: 'Hits every enemy nearby', pro: 'Grows with your champion', con: 'Needs enemies close by', points: [32, 0, 41, 21, 64, 16, 48, 34, 60, 56, 38, 48, 28, 64, 24, 44, 0, 48, 17, 32, 6, 10, 26, 19] },
  warleader: { name: 'Warleader', color: '#f0c04a', effect: '+20% hit, +20% toughness', summary: 'Units near your champion', pro: 'Better with a large army', con: 'Stops if your champion falls', points: [8, 0, 60, 6, 46, 20, 60, 34, 16, 34, 16, 64, 8, 64] },
  harvest: { name: 'Harvest', color: '#8fbf4a', effect: '+60 of each element', summary: 'Helps with your next building', pro: 'Helps right away', con: 'No help later on', points: [22, 4, 42, 4, 38, 16, 56, 40, 50, 60, 14, 60, 8, 40, 26, 16] },
  rally: { name: 'Rally', color: '#5fc46b', effect: 'Heals 30%', summary: 'Heals units nearby', pro: 'Saves a whole army', con: 'Does not heal your champion', points: [20, 0, 40, 0, 40, 20, 60, 20, 60, 40, 40, 40, 40, 60, 20, 60, 20, 40, 0, 40, 0, 20, 20, 20] },
  might: { name: 'Might', color: '#e0564a', effect: 'More health, more damage', summary: 'Only for your champion', pro: 'Strikes hit harder too', con: 'Does nothing for your units', points: [32, 0, 42, 14, 40, 40, 54, 40, 54, 48, 37, 48, 37, 64, 27, 64, 27, 48, 10, 48, 10, 40, 24, 40, 22, 14] },
  greatHarvest: { name: 'Great Harvest', color: '#8fbf4a', effect: '+120 of each element', summary: 'Helps with your next buildings', pro: 'Helps right away', con: 'Little use if your plots are full', points: [18, 0, 46, 0, 40, 14, 64, 40, 58, 64, 6, 64, 0, 40, 24, 14] },
  stampede: { name: 'Stampede', color: '#c98a5a', effect: '96 damage, pushes back', summary: 'Drives back every enemy nearby', pro: 'Saves your castle from a siege', con: 'Less damage than Heavy Strike', points: [0, 6, 16, 6, 32, 32, 48, 32, 32, 6, 48, 6, 64, 32, 48, 58, 32, 58, 48, 32, 32, 32, 16, 58, 0, 58, 16, 32] },
  unbroken: { name: 'Unbroken', color: '#9fd6e8', effect: 'Once each life, at 50% health', summary: 'Your champion gets back up', pro: 'Lasts longer in every fight', con: 'Only once until it falls for good', points: [32, 0, 60, 30, 42, 30, 42, 64, 22, 64, 22, 30, 4, 30] },
  mend: { name: 'Mend', color: '#b8bfcc', effect: 'Up to +2000 health', summary: 'Heals your castle', pro: 'Decides a close match', con: 'Never above full health', points: [4, 4, 16, 4, 16, 16, 26, 16, 26, 4, 38, 4, 38, 16, 48, 16, 48, 4, 60, 4, 60, 60, 4, 60] },
};

const OFFER = { active: 'heavyStrike', passive: 'warleader', wildCard: 'harvest' };
export const OFFERED = Object.values(OFFER);

/** `rise` from 0 to 1: how far they have come up. `left`: how much time is left, from 1 to 0. */
export function drawCards(g, rise, left, chosen = null) {
  if (rise <= 0) return;
  g.save();
  g.translate(0, (1 - rise) * 320);
  g.fillStyle = '#14161c';
  g.fillRect(0, 412, 1280, 320);
  g.textAlign = 'center';
  g.textBaseline = 'top';
  const text = (value, x, y, size, color = '#e8e3d8') => {
    g.font = `${size}px system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(value, x, y);
  };
  text('Your champion arrives. Choose one:', 640, 417, 34);
  g.fillStyle = '#f0c04a';
  g.fillRect(640 - 605 * left, 459, 1210 * left, 8);
  Object.entries(OFFER).forEach(([kind, power], i) => {
    const x = 640 + (i - 1) * 410;
    const info = POWER_INFO[power];
    g.globalAlpha = chosen === null || chosen === i ? 1 : 0.35;
    g.fillStyle = '#37415a';
    g.fillRect(x - 191, 476, 382, 236);
    g.strokeStyle = info.color;
    g.lineWidth = chosen === i ? 8 : 4;
    g.strokeRect(x - 191, 476, 382, 236);
    const { points, color } = info;
    g.save();
    g.translate(x - 182, 482);
    g.scale(0.75, 0.75);
    g.fillStyle = color;
    g.beginPath();
    for (let k = 0; k < points.length; k += 2) g.lineTo(points[k], points[k + 1]);
    g.fill();
    g.restore();
    text(KIND_NAMES[kind], x, 480, 24, '#b8bfcc');
    text(info.name, x, 506, 34);
    text(info.effect, x, 552, 26, '#f0c04a');
    text(info.summary, x, 588, 24);
    text(`+ ${info.pro}`, x, 632, 24, '#8fe39a');
    text(`\u2212 ${info.con}`, x, 666, 24, '#ff9c8a');
  });
  g.restore();
  g.textBaseline = 'alphabetic';
}

/** Both choices, each below the champion it belongs to. */
export function drawReveal(g, own, enemy, rise) {
  if (rise <= 0) return;
  g.save();
  g.translate(0, (1 - rise) * 320);
  g.fillStyle = '#14161c';
  g.fillRect(0, 412, 1280, 320);
  g.textAlign = 'center';
  g.textBaseline = 'top';
  const text = (value, x, y, size, color = '#e8e3d8') => {
    g.font = `${size}px system-ui, sans-serif`;
    g.fillStyle = color;
    g.fillText(value, x, y);
  };
  text('Both have chosen', 640, 417, 34);
  [own, enemy].forEach((power, player) => {
    const x = 640 + (player ? 300 : -300);
    const info = POWER_INFO[power];
    g.fillStyle = '#37415a';
    g.fillRect(x - 191, 476, 382, 200);
    g.lineWidth = 8;
    g.strokeStyle = player ? '#b5483a' : '#6fa9c4';
    g.strokeRect(x - 191, 476, 382, 200);
    const { points, color } = info;
    g.save();
    g.translate(x - 176, 492);
    g.scale(0.75, 0.75);
    g.fillStyle = color;
    g.beginPath();
    for (let k = 0; k < points.length; k += 2) g.lineTo(points[k], points[k + 1]);
    g.fill();
    g.restore();
    text(player ? 'Enemy' : 'You', x, 490, 24, '#b8bfcc');
    text(info.name, x, 520, 34);
    text(info.effect, x, 570, 26, '#f0c04a');
    text(info.summary, x, 612, 24);
  });
  g.restore();
  g.textBaseline = 'alphabetic';
}
