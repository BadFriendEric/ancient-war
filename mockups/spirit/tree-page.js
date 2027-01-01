/* global document, window */
// The Spirit Tree of the game at every height, with its buds, planting and fruit.
// It runs the real classes from src/render, on the real land.
import { Game, Input, Scene } from 'phaser';
import { bakeWaiting } from '../../src/render/sheets';
import { createGameConfig } from '../../src/render/config';
import { FINE } from '../../src/render/drawings/fine/set';
import { isCalm, setCalm } from '../../src/render/effects/calm';
import { useDrawnStyle } from '../../src/render/fileArt';
import { createLandArt } from '../../src/render/landArt';
import { createTreeArt, SpiritTree } from '../../src/render/spiritTree';
import { addTerrain } from '../../src/render/Terrain';
import { createBudLights, TreeBuds } from '../../src/render/treeBuds';
import { BUDS, budFolder } from '../../src/render/treePlan';
import { createLifeArt, VillageLife } from '../../src/render/VillageLife';

const ELEMENTS = ['fire', 'water', 'earth', 'air'];
const FRUIT = ['fire', 'water', 'earth'];
// Shorter than in the game, so that nobody has to wait here.
const GROWS = 12;
const RIPENS = 10;
const LASTS = 12;

const model = {
  open: [], choosing: null, growing: null,
  enemy: { fire: 0, water: 0, earth: 0, air: 0 },
  fruit: {}, speed: 1,
};
window.tree = model;

/** The great bud of a twig needs its small one. */
const offers = (element) =>
  ['army', 'village'].flatMap((twig) => BUDS.filter((bud) => bud.element === element && bud.twig === twig && !model.open.includes(bud)).slice(0, 1));

function plant(bud) {
  model.open = [...model.open, bud];
  model.choosing = null;
  model.growing = 0;
  draw();
}

class Page extends Scene {
  constructor() { super('Match'); }
  create() {
    createLandArt(this); createTreeArt(this); createLifeArt(this); createBudLights(this);
    addTerrain(this).setDepth(-1);
    this.tree = new SpiritTree(this);
    this.life = new VillageLife(this);
    this.buds = new TreeBuds(this);
    this.input.on(Input.Events.POINTER_DOWN, ({ worldX: x, worldY: y }) => {
      const bud = this.buds.tapped({ x, y });
      if (bud) { plant(bud); return; }
      const fruit = this.buds.tappedFruit({ x, y });
      if (fruit) { model.fruit[fruit] = 0; draw(); }
    });
    window.page = this;
  }
  update(_, passed) {
    bakeWaiting(8);
    const elapsed = Math.min(passed, 50) * model.speed;
    if (model.growing !== null && (model.growing += elapsed / 1000 / GROWS) >= 1) { model.growing = null; draw(); }
    for (const element of FRUIT) {
      if (model.fruit[element] === undefined) continue;
      model.fruit[element] += elapsed / 1000;
      // Nobody used it, so it used itself.
      if (model.fruit[element] >= RIPENS + LASTS) model.fruit[element] = 0;
    }
    this.buds.update({
      open: model.open,
      offered: model.choosing === null ? [] : offers(model.choosing),
      growing: model.growing,
      fruit: Object.entries(model.fruit).map(([element, time]) => ({ element, ripe: Math.min(1, time / RIPENS), left: 1 - Math.max(0, time - RIPENS) / LASTS })),
    }, elapsed);
    this.tree.update([this.buds.grown, model.enemy], this.buds.waking);
    this.life.update();
  }
}

const controls = document.getElementById('controls');
function row(name, ...buttons) {
  const line = document.createElement('div');
  const title = document.createElement('b');
  title.textContent = name;
  line.append(title, ...buttons.map(([text, press, { off = false, on = false } = {}]) => {
    const button = document.createElement('button');
    button.textContent = text; button.disabled = off; button.className = on ? 'on' : '';
    button.onclick = () => { press(); draw(); };
    return button;
  }));
  controls.append(line);
}
const big = (word) => word[0].toUpperCase() + word.slice(1);
function draw() {
  controls.replaceChildren();
  row('Plant a seed of', ...ELEMENTS.map((element) => [big(element), () => { model.choosing = model.choosing === element ? null : element; }, { off: model.growing !== null || offers(element).length === 0, on: model.choosing === element }]));
  row('Your boughs', ...ELEMENTS.map((element) => {
    const count = model.open.filter((bud) => bud.element === element).length;
    return [`${big(element)} ${count}`, () => {
      // Adds one without planting. After the fourth it starts again.
      model.open = count === 4 ? model.open.filter((bud) => bud.element !== element) : [...model.open, offers(element)[0]];
    }];
  }));
  row('Enemy boughs', ...ELEMENTS.map((element) => [`${big(element)} ${model.enemy[element]}`, () => { model.enemy[element] = (model.enemy[element] + 1) % 5; }]));
  row('Fruit', ...FRUIT.map((element) => [big(element), () => { if (model.fruit[element] === undefined) model.fruit[element] = 0; else delete model.fruit[element]; }, { on: model.fruit[element] !== undefined }]));
  row('Everything', ['Asleep', () => { model.open = []; model.fruit = {}; model.growing = null; model.choosing = null; model.enemy = { fire: 0, water: 0, earth: 0, air: 0 }; }], ['Awake', () => { model.open = [...BUDS]; model.choosing = null; model.enemy = { fire: 4, water: 4, earth: 4, air: 4 }; }], ['Calm', () => { setCalm(!isCalm()); }, { on: isCalm() }], ['Slow', () => { model.speed = model.speed === 1 ? 0.3 : 1; }, { on: model.speed !== 1 }]);
}
window.names = BUDS.map(budFolder);
useDrawnStyle(FINE);
draw();
new Game({ ...createGameConfig('game', null), scene: [Page] });
