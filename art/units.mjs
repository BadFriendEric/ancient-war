// Units as lists of parts, back to front. [role, path] fills a shape and [role, path, width]
// draws a line. Feet are at 0,0, everyone faces right, and an ordinary unit is about 70 tall.

const disc = (x, y, r) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`;
const poly = (...points) => `M${points.join('L')}z`;

function star(x, y, points, inner, outer) {
  const corners = Array.from({ length: points * 2 }, (_, i) => {
    const angle = (Math.PI * i) / points - Math.PI / 2;
    const radius = i % 2 ? inner : outer;
    return `${(x + radius * Math.cos(angle)).toFixed(1)} ${(y + radius * Math.sin(angle)).toFixed(1)}`;
  });
  return poly(...corners);
}

/** Blue has a round crest, red has spikes. */
const crest = (team, y = 0) => [
  'shade',
  team === 'blue'
    ? `M-11 ${y - 52}Q-12 ${y - 73} 4 ${y - 72}Q12 ${y - 70} 11 ${y - 61}L0 ${y - 60}z`
    : poly(
        `-11 ${y - 52}`,
        `-16 ${y - 68}`,
        `-6 ${y - 63}`,
        `-3 ${y - 76}`,
        `3 ${y - 64}`,
        `11 ${y - 71}`,
        `9 ${y - 58}`,
      ),
];

/** Blue has a disc, red has a chevron. */
const emblem = (team, x, y, r) => [
  'emblem',
  team === 'blue'
    ? disc(x, y, r * 0.75)
    : poly(
        `${x - r} ${y + r * 0.7}`,
        `${x} ${y - r}`,
        `${x + r} ${y + r * 0.7}`,
        `${x} ${y + r * 0.1}`,
      ),
];

const legs = ['skin', 'M-10 -22L-14 0h9l5 -13l6 13h9L7 -22z'];
const tunic = ['cloth', 'M-10 -43Q0 -47 9 -43L12 -17H-13z'];
const head = ['skin', disc(1, -51, 8.5)];

export const UNITS = {
  melee: {
    parts: (team) => [
      legs,
      tunic,
      head,
      crest(team),
      ['metal', 'M-9 -46V-52A10 11 0 0 1 11 -52V-50H4V-43H-4z'],
      ['metal', poly('15 -43', '27 -73', '33 -76', '32 -69', '20 -41')],
      ['wood', 'M12 -45L23 -39', 3],
      ['cloth', disc(8, -28, 14)],
      emblem(team, 8, -28, 7),
    ],
  },
  ranged: {
    parts: (team) => [
      ['wood', poly('-20 -46', '-12 -50', '-5 -24', '-13 -21')],
      legs,
      tunic,
      head,
      // Blue's hood is smooth. Red's has the spikes the rest of its army wears.
      [
        'shade',
        team === 'blue'
          ? 'M-12 -42Q-15 -67 1 -66Q10 -65 11 -55L4 -53Q-1 -50 2 -42z'
          : 'M-12 -42L-14 -54L-22 -62L-11 -62L-11 -74L-2 -65L6 -71L11 -55L4 -53Q-1 -50 2 -42z',
      ],
      emblem(team, -1, -31, 5),
      ['metal', 'M15 -68L6 -37L15 -7', 1.2],
      ['wood', 'M15 -68Q41 -37 15 -7', 4],
      ['wood', 'M4 -37H34', 2.4],
      ['metal', poly('32 -43', '44 -37', '32 -31')],
    ],
  },
  armored: {
    parts: (team) => [
      ['metal', 'M-19 -20V0H-5V-12H3V0H17V-20z'],
      ['metal', 'M-23 -44Q-20 -52 -8 -50H10V-14H-21z'],
      crest(team, -4),
      ['metal', 'M-11 -47V-60Q1 -70 13 -60V-47z'],
      ['dark', 'M0 -58h13v4h-13z'],
      ['cloth', 'M-3 -48Q11 -54 25 -48V-4Q11 1 -3 -4z'],
      emblem(team, 11, -27, 9),
    ],
  },
  antiArmor: {
    parts: (team) => [
      legs,
      tunic,
      head,
      crest(team),
      ['metal', 'M-15 -49Q-2 -66 17 -49z'],
      emblem(team, -1, -34, 5),
      ['wood', 'M-28 -11L40 -47', 4],
      ['metal', poly('35 -52', '62 -59', '43 -39')],
    ],
  },
  champion: {
    scale: 1.3,
    parts: (team) => [
      ['shade', 'M-4 -45Q-30 -40 -40 -3Q-26 -10 -10 -6L4 -40z'],
      legs,
      ['gold', 'M-13 -44Q0 -50 12 -44L13 -17H-15z'],
      ['cloth', 'M-15 -22H13L16 -10L8 -14L1 -8L-7 -14L-17 -10z'],
      head,
      [
        'shade',
        team === 'blue'
          ? 'M-14 -42Q-26 -76 2 -80Q18 -80 17 -64L0 -60Q-8 -56 -6 -46z'
          : poly(
              '-13 -44',
              '-27 -62',
              '-14 -61',
              '-17 -80',
              '-5 -68',
              '3 -86',
              '7 -68',
              '19 -76',
              '12 -56',
            ),
      ],
      ['gold', 'M-9 -45V-52A10 11 0 0 1 11 -52V-50H4V-42H-4z'],
      ['metal', poly('14 -44', '31 -88', '39 -94', '39 -84', '21 -40')],
      ['gold', 'M10 -46L25 -39', 4],
      ['cloth', disc(9, -28, 16)],
      ['gold', star(9, -28, 6, 5, 11)],
    ],
  },
};
