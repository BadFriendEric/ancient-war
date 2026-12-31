// The three takes, the light they stand in, and the colours of the elements.

export const LIGHTS = {
  dusk: {
    name: 'Dusk',
    ambient: [0.78, 0.82, 0.97],
    shadow: '#0c1338',
    rim: '#8cc4ff',
    rimPower: 1,
    glow: 1,
  },
  sunset: {
    name: 'Sunset',
    ambient: [1, 0.86, 0.76],
    shadow: '#3d1540',
    rim: '#ffc06a',
    rimPower: 1.1,
    glow: 0.8,
  },
  day: {
    name: 'Daylight',
    ambient: [1, 1, 1],
    shadow: '#2c2f5e',
    rim: '#fff7d6',
    rimPower: 0.7,
    glow: 0.5,
  },
};

export const STYLES = {
  carved: {
    name: 'Carved Masks',
    look: {
      line: 3.6,
      ink: '#1c1018',
      shade: 0.42,
      shadeShift: [5, -5],
      rim: 0.55,
      rimShift: [-3.5, 3],
      gradient: 0,
    },
  },
  wild: {
    name: 'Wildbloods',
    look: {
      line: 2.1,
      ink: null,
      shade: 0.34,
      shadeShift: [4, -4],
      rim: 0.6,
      rimShift: [-2.5, 2],
      gradient: 0.34,
    },
  },
  beast: {
    name: 'Beast Cloaks',
    look: {
      line: 0,
      shade: 0.5,
      shadeShift: [6, -6],
      rim: 0.95,
      rimShift: [-2.4, 1.8],
      deepen: 0.34,
      deepColor: '#171328',
      selfRim: true,
      gradient: 0,
    },
  },
};

// Quick variations on Beast Cloaks. They share its poses, hoods, lodge and land.
const variant = (name, options, look) => ({ name, base: 'beast', ...options, look: { ...STYLES.beast.look, ...look } });
Object.assign(STYLES, {
  cubs: variant('Cubs', { build: 'cubs', head: 1.5, eyes: 1.3, round: true, weapon: 1.3, fang: 1.35 }, { deepen: 0.24 }),
  bone: variant('Bone Hoods', { build: 'stocky', hood: 'bone', head: 1.3, weapon: 1.2, fang: 1.5, spikes: true }, { deepen: 0.42 }),
  faces: variant('Faces', { build: 'stocky', face: true, head: 1.42, eyes: 1.15, round: true, weapon: 1.2, fang: 1.25 }, { line: 1.8, ink: '#1d1228', deepen: 0.14, rim: 0.6 }),
  spirits: variant('Spirits', { build: 'stocky', head: 1.32, eyes: 1.5, weapon: 1.2, fang: 1.3, spikes: true, trails: true }, { deepen: 0.76, deepColor: '#0c0a20', rim: 1, rimShift: [-3.4, 2.6], shade: 0.3 }),
});
/** The styles offered on the page. The first two takes still work from the address. */
export const OFFERED = ['beast', 'cubs', 'bone', 'faces', 'spirits'];
export const baseOf = (style) => STYLES[style].base ?? style;

/** main, second, deep, and three glowing colours from hot to deep. */
export const ELEMENTS = {
  fire: {
    main: '#e4482a',
    soft: '#ff9b35',
    deep: '#7c1f22',
    glow: ['#fff0b0', '#ffb02c', '#ff5410'],
  },
  water: {
    main: '#2f86dc',
    soft: '#7bdcf5',
    deep: '#1b3f86',
    glow: ['#e8feff', '#62d4ff', '#1f7ff0'],
  },
  earth: {
    main: '#719f3c',
    soft: '#bbdb62',
    deep: '#3a5230',
    glow: ['#f4ffc8', '#b4e84e', '#5f9c2c'],
  },
  air: {
    main: '#bfe9de',
    soft: '#f6fffa',
    deep: '#67a5a5',
    glow: ['#ffffff', '#d6fff5', '#86dccd'],
  },
};

/** [main element, second element, share of the main one], from the recipes the game had then. */
export const UNITS = {
  dancer: { name: 'Ember Dancer', recipe: ['fire', 'earth', 0.75], text: '75 Fire, 25 Earth' },
  slinger: { name: 'Wind Slinger', recipe: ['air', 'fire', 0.67], text: '100 Air, 50 Fire' },
  bearer: { name: 'Stone Bearer', recipe: ['earth', 'water', 0.62], text: '125 Earth, 75 Water' },
  spear: { name: 'Tide Spear', recipe: ['water', 'air', 0.6], text: '60 Water, 40 Air' },
  champion: { name: 'Champion', recipe: ['fire', 'air', 0.5], text: 'All four elements' },
  gatherer: { name: 'Ember gatherer', recipe: ['fire', 'earth', 0.75], text: 'Fire' },
};
