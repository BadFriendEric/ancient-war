// The powers of docs/experiments/POWERS.md, in words that fit a card. Names and numbers may still change.
export const ELEMENTS = ['fire', 'water', 'earth', 'air'];
export const NAMES = { fire: 'Fire', water: 'Water', earth: 'Earth', air: 'Air' };
/** The unit of each element, and what beats it. */
export const UNIT = { fire: 'melee', water: 'antiArmor', earth: 'armored', air: 'ranged' };
export const UNITS = { fire: 'Ember Dancers', water: 'Tide Spears', earth: 'Stone Bearers', air: 'Wind Slingers' };
export const LOSES_TO = { fire: 'water', water: 'earth', earth: 'air', air: 'fire' };
export const KINDS = {
  devotion: { name: 'Devotion', note: 'always on' },
  command: { name: 'Command', note: 'you strike' },
  wild: { name: 'Wild card', note: 'bends a rule' },
};
const NATURE = { fire: 'now burn whoever they hit', water: 'now heal all the time', earth: 'now shrug off damage', air: 'now hit one more enemy' };
export const DEVOTIONS = {
  twinBirth: { name: 'Twin Birth', text: (e) => [UNITS[e], 'often arrive in pairs'] },
  unbowed: { name: 'Unbowed', text: (e) => [`${NAMES[LOSES_TO[e]]} no longer beats`, `your ${UNITS[e]}`] },
  trueNature: { name: 'True Nature', text: (e) => [UNITS[e], NATURE[e]] },
};
export const COMMANDS = {
  fire: { name: 'Eruption', text: ['Tap 3 spots on the road:', 'the ground explodes'] },
  water: { name: 'Sacred Springs', text: ['Tap 3 spots on the road:', 'springs heal your units'] },
  earth: { name: 'Stampede', text: ['Tap 3 spots on the road:', 'a herd drives them back'] },
  air: { name: 'Sky\u2019s Wrath', text: ['Tap 3 spots on the road:', 'lightning strikes'] },
};
export const WILDS = {
  earlyWisdom: { name: 'Early Wisdom', text: ['Your gatherers learn', 'twice as fast'] },
  generousLand: { name: 'Generous Land', text: ['The land gives you half', 'more of everything'] },
  sixthSoul: { name: 'Sixth Soul', text: ['A sixth gatherer may join,', 'and the next is free'] },
  sharedBlood: { name: 'Shared Blood', text: ['Your champion gains the', 'gifts of all your lodges'] },
  reforge: { name: 'Reforge', text: ['Turn 3 lodges into', 'another type'] },
  beyondLimit: { name: 'Beyond the Limit', text: ['Raise one lodge', 'to level 4'] },
};
