import { PLAYSTYLES } from '../ai/opponents';
import type { MatchScene } from '../render/MatchScene';
import { HUT_INFO } from '../render/hutInfo';
import { BUILDING_NAMES } from '../render/names';
import { formatClock } from '../render/format';
import { BEASTS } from '../render/drawings/beasts/set';
import { INK } from '../render/drawings/ink/set';
import { useArtSet, useDrawnStyle } from '../render/fileArt';
import { limitMemory, memoryLimit } from '../render/sheetMemory';
import { pictureInfo } from '../render/sheets';
import {
  checkStat,
  DEFAULT_RULES,
  EARLIER_NUMBERS,
  HUT_TYPES,
  SPECIAL_TYPES,
  type Tunable,
  TUNABLES,
  TICK_RATE,
  type Tuning,
  withStats,
} from '../sim';
import { loadArtSet, SET_NAMES } from './artFiles';
import './testingMode.css';
import { changedValues, defaultOf, exportJson, parseSaved } from './values';

// GitHub Pages shares its storage between all projects of the same owner.
const STORAGE_KEY = 'ancient-war:tuning';
const SANDBOX = 'sandbox';
/** What the address calls the first version of Beast Cloaks. */
const VERSION_1 = 'beast-cloaks-1';
/** Unfinished. What it doesn't have yet comes from version 2. */
const VERSION_3 = 'beast-cloaks-3';
/** The next style, also unfinished. It borrows from version 2 as well. */
const INKED_BEASTS = 'inked-beasts';
const SPEEDS = [0.5, 1, 2, 4];
const REFRESH_MS = 200;

/** Adds the button and panel for changing the game while playing it. Call before the game starts. */
export async function addTestingMode(match: MatchScene): Promise<void> {
  const megabytes = Number(new URL(location.href).searchParams.get('memory'));
  if (megabytes > 0) limitMemory(megabytes);
  let values = loadValues();
  match.startRules = withStats(DEFAULT_RULES, values);

  const tab = createButton('', () => {
    setOpen(true);
  });
  tab.className = 'testing-tab';
  const panel = document.createElement('aside');
  panel.className = 'testing-panel';
  panel.setAttribute('aria-label', 'Testing mode');

  const setOpen = (open: boolean) => {
    document.body.classList.toggle('testing-open', open);
    panel.hidden = !open;
    // Makes Phaser fit the game to its new size at once.
    window.dispatchEvent(new Event('resize'));
  };

  const setValue = (tunable: Tunable, value: number) => {
    values = changedValues({ ...values, [tunable.path]: value });
    saveValues(values);
    match.startRules = withStats(DEFAULT_RULES, values);
    if (!tunable.needsRestart) match.tune(tunable.path, value);
    showChanges();
  };
  const rows = TUNABLES.map((tunable) => createRow(tunable, setValue));
  const setNumbers = (numbers: Readonly<Tuning>) => {
    for (const { tunable } of rows) {
      const value = numbers[tunable.path];
      if (value !== undefined) setValue(tunable, value);
    }
  };
  const showChanges = () => {
    const count = Object.keys(values).length;
    for (const row of rows) row.show(values[row.tunable.path] ?? defaultOf(row.tunable.path));
    tab.textContent = count === 0 ? 'Testing mode' : `Testing mode (${count} changed)`;
    tab.classList.toggle('changed', count > 0);
    for (const button of [resetAll, copy, download]) button.disabled = count === 0;
    const isOn = values[SANDBOX] === 1;
    sandbox.textContent = isOn ? 'Sandbox is on' : 'Sandbox';
    sandbox.setAttribute('aria-pressed', String(isOn));
    allOpen.textContent = isAllOpen() ? 'Everything is open' : 'Open everything';
    allOpen.setAttribute('aria-pressed', String(isAllOpen()));
    earlier.textContent = isEarlier() ? 'Earlier numbers are on' : 'Earlier numbers';
    earlier.setAttribute('aria-pressed', String(isEarlier()));
  };

  // Everything is free and works at once, to try buildings quickly.
  const sandbox = createButton('Sandbox', () => {
    const tunable = TUNABLES.find(({ path }) => path === SANDBOX);
    if (tunable) setValue(tunable, values[SANDBOX] === 1 ? 0 : 1);
  });
  // To try what opens later without waiting for it.
  const chapters = TUNABLES.map(({ path }) => path).filter((path) => path.endsWith('.chapter'));
  const isAllOpen = () => chapters.every((path) => (values[path] ?? defaultOf(path)) === 0);
  const allOpen = createButton('', () => {
    const open = isAllOpen();
    setNumbers(Object.fromEntries(chapters.map((path) => [path, open ? defaultOf(path) : 0])));
  });
  // For comparing. Everything else that was changed stays.
  const paths = Object.keys(EARLIER_NUMBERS);
  const isEarlier = () => paths.every((path) => values[path] === EARLIER_NUMBERS[path]);
  const earlier = createButton('', () => {
    const usual = Object.fromEntries(paths.map((path) => [path, defaultOf(path)]));
    setNumbers(isEarlier() ? usual : EARLIER_NUMBERS);
  });
  const pause = createButton('Pause', () => {
    match.paused = !match.paused;
    refresh();
  });
  pause.className = 'pause';
  const tick = createButton('1 tick', () => {
    match.stepOnce();
    refresh();
  });
  const speeds = SPEEDS.map((speed) =>
    createButton(`${speed}x`, () => {
      match.speed = speed;
      refresh();
    }),
  );
  const numbers = createButton('Damage numbers', () => {
    match.damageNumbers = !match.damageNumbers;
    refresh();
  });
  const time = document.createElement('output');
  const clock = document.createElement('span');
  const seed = document.createElement('code');
  const pictures = document.createElement('output');
  const refresh = () => {
    const { info, paused } = match;
    pause.textContent = paused ? 'Resume' : 'Pause';
    pause.setAttribute('aria-pressed', String(paused));
    numbers.setAttribute('aria-pressed', String(match.damageNumbers));
    tick.disabled = !paused || !info.playing;
    speeds.forEach((button, i) => {
      button.setAttribute('aria-pressed', String(SPEEDS[i] === match.speed));
    });
    setText(time, paused ? 'Changes and taps wait for the next tick' : 'Running');
    setText(clock, formatClock(info.clock));
    setText(seed, String(info.seed));
    setText(pictures, describePictures());
  };

  const resetAll = createButton('Reset all', () => {
    for (const { tunable } of rows) {
      if (values[tunable.path] !== undefined) setValue(tunable, defaultOf(tunable.path));
    }
  });
  const copied = document.createElement('output');
  const copy = createButton('Copy JSON', () => {
    navigator.clipboard.writeText(exportJson(values)).then(
      () => {
        copied.textContent = 'Copied. Save it as a file, then run: npm run tune -- file.json';
      },
      () => {
        copied.textContent = 'The browser did not allow copying. Use Download JSON.';
      },
    );
  });
  const download = createButton('Download JSON', () => {
    const url = URL.createObjectURL(new Blob([exportJson(values)], { type: 'application/json' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tuning.json';
    link.click();
    URL.revokeObjectURL(url);
    copied.textContent = 'Now run: npm run tune -- path/to/tuning.json';
  });

  const title = document.createElement('h2');
  title.textContent = 'Testing mode';
  const seedLine = document.createElement('span');
  seedLine.append('Match time ', clock, ' · Seed ', seed);
  const header = document.createElement('header');
  header.append(
    createLine(
      title,
      createButton('Close', () => {
        setOpen(false);
      }),
    ),
    createLine(pause, tick, ...speeds),
    time,
    createLine(seedLine),
    pictures,
    createLine(
      createButton('Restart, same seed', () => {
        match.restart(match.info.seed);
      }),
      createButton('Restart, new seed', () => {
        match.restart();
      }),
      createButton('Start screen', () => {
        match.toStart();
      }),
    ),
    createLine(sandbox, createOpponentChoice(match)),
    createLine(allOpen, earlier),
    createLine(numbers),
    createLine(resetAll, copy, download),
    copied,
    ...(await createArtChoice()),
  );
  panel.append(header, ...createGroups(rows));
  document.body.append(tab, panel);
  setOpen(false);
  showChanges();
  refresh();
  setInterval(refresh, REFRESH_MS);
}

/** How long the pictures took, and how much memory they need. */
function describePictures(): string {
  const { bytes, most, sheets, isPainted, drawn, readyAt } = pictureInfo();
  const mb = (one: number) => String(Math.round(one / 1_000_000));
  return [
    `Pictures: ${mb(bytes)} of ${mb(memoryLimit())} MB in ${sheets} sheets, at most ${mb(most)} MB`,
    readyAt === null ? 'loading' : `ready after ${(readyAt / 1000).toFixed(1)} s`,
    isPainted ? `painted ahead, ${drawn} drawn here` : `${drawn} drawn here`,
  ].join(' · ');
}

/** How the opponent plays, from now on. */
function createOpponentChoice(match: MatchScene): HTMLElement {
  const select = document.createElement('select');
  select.append(
    new Option('plays as usual', ''),
    new Option('sleeps', 'asleep'),
    new Option('sends only basic units', 'basic'),
    ...SPECIAL_TYPES.map((type) => new Option(`sends ${BUILDING_NAMES[type]}`, type)),
    ...HUT_TYPES.map((type) => new Option(`loves ${HUT_INFO[type].name}`, type)),
    ...PLAYSTYLES.map((style) => new Option(`follows ${style}`, style)),
  );
  select.addEventListener('change', () => {
    const favourite = HUT_TYPES.find((type) => type === select.value);
    const playstyle = PLAYSTYLES.find((style) => style === select.value);
    const chosen = SPECIAL_TYPES.find((type) => type === select.value);
    const special = select.value === 'basic' ? null : chosen;
    match.setOpponent({ asleep: select.value === 'asleep', favourite, playstyle, special });
  });
  const label = document.createElement('label');
  label.append('Opponent ', select);
  return label;
}

/** Shows the art style named in the address, and lets you choose another one. */
async function createArtChoice(): Promise<HTMLElement[]> {
  const address = new URL(location.href);
  const chosen = address.searchParams.get('art') ?? '';
  const select = document.createElement('select');
  select.append(
    new Option('Beast Cloaks 2 (as in the game)', ''),
    new Option('Inked Beasts (units and champions)', INKED_BEASTS),
    new Option('Beast Cloaks 3 (unfinished)', VERSION_3),
    new Option('Beast Cloaks 1 (the first version)', VERSION_1),
    ...SET_NAMES.map((name) => new Option(name)),
  );
  const isSet = SET_NAMES.includes(chosen);
  const isStyle = [INKED_BEASTS, VERSION_3, VERSION_1].includes(chosen);
  select.value = isSet || isStyle ? chosen : '';
  select.addEventListener('change', () => {
    if (select.value === '') address.searchParams.delete('art');
    else address.searchParams.set('art', select.value);
    // Loads the page again, so that only one set is ever in memory.
    location.href = address.href;
  });
  const label = document.createElement('label');
  label.append('Art style ', select);
  // The second name is from when version 2 wasn't the usual one yet.
  if (chosen === '' || chosen === 'beast-cloaks-2') return [createLine(label)];

  if (chosen === VERSION_3 || chosen === INKED_BEASTS) {
    useDrawnStyle(chosen === VERSION_3 ? INK : BEASTS);
    return [createLine(label)];
  }

  // Version 1 also draws what a set doesn't have.
  if (isSet || chosen === VERSION_1) useDrawnStyle(null);
  if (chosen === VERSION_1) return [createLine(label)];
  const { set, problems } = await loadArtSet(chosen);
  useArtSet(set);
  const files = [...set.arts.keys(), ...(set.land === null ? [] : ['land'])].sort();
  const note = document.createElement('output');
  note.textContent = [`From files: ${files.join(', ') || 'nothing'}`, ...problems].join('. ');
  for (const problem of problems) console.warn(problem);
  return [createLine(label), note];
}

interface Row {
  tunable: Tunable;
  element: HTMLElement;
  /** Shows this value, and drops an invalid one that was typed. */
  show: (value: number) => void;
}

function createRow(tunable: Tunable, setValue: (tunable: Tunable, value: number) => void): Row {
  const { path, label, min, max, step, unit, needsRestart } = tunable;
  const element = document.createElement('div');
  element.className = 'testing-value';
  element.dataset['path'] = path;
  const id = `testing-${path}`;
  const name = document.createElement('label');
  name.htmlFor = id;
  name.textContent = label;

  const createInput = (type: 'number' | 'range') => {
    const input = document.createElement('input');
    Object.assign(input, { type, min: String(min), max: String(max), step: String(step) });
    return input;
  };
  const number = createInput('number');
  number.id = id;
  const slider = createInput('range');
  slider.setAttribute('aria-label', label);
  const note = document.createElement('small');
  const error = document.createElement('small');
  error.className = 'error';
  error.setAttribute('role', 'alert');

  const describe = (value: number) => {
    const parts = [
      ...(unit === 'ticks' ? [`${value / TICK_RATE} s`] : []),
      ...(value === defaultOf(path) ? [] : [`default ${defaultOf(path)}`]),
      ...(needsRestart ? ['from the next restart'] : []),
    ];
    setText(note, parts.join(' · '));
  };
  const show = (value: number) => {
    number.value = String(value);
    slider.value = String(value);
    number.removeAttribute('aria-invalid');
    error.textContent = '';
    element.classList.toggle('changed', value !== defaultOf(path));
    describe(value);
  };

  number.addEventListener('change', () => {
    // An empty field gives NaN, which is refused like any other invalid value.
    const value = number.valueAsNumber;
    const problem = checkStat(path, value);
    if (problem === null) {
      setValue(tunable, value);
      return;
    }
    number.setAttribute('aria-invalid', 'true');
    error.textContent = `${problem}. Not applied.`;
  });
  // Only the numbers follow while dragging, so that one drag is one command.
  slider.addEventListener('input', () => {
    number.value = slider.value;
    describe(slider.valueAsNumber);
  });
  slider.addEventListener('change', () => {
    setValue(tunable, slider.valueAsNumber);
  });
  const reset = createButton('↺', () => {
    setValue(tunable, defaultOf(path));
  });
  reset.setAttribute('aria-label', `Reset ${label}`);
  element.append(name, number, reset, slider, note, error);
  return { tunable, element, show };
}

function createGroups(rows: readonly Row[]): HTMLElement[] {
  return [...new Set(rows.map(({ tunable }) => tunable.group))].map((group) => {
    const details = document.createElement('details');
    const summary = document.createElement('summary');
    summary.textContent = group;
    const members = rows.filter(({ tunable }) => tunable.group === group);
    details.append(summary, ...members.map(({ element }) => element));
    return details;
  });
}

function createButton(text: string, onClick: () => void): HTMLButtonElement {
  const button = document.createElement('button');
  button.type = 'button';
  button.textContent = text;
  button.addEventListener('click', onClick);
  return button;
}

function createLine(...children: HTMLElement[]): HTMLElement {
  const line = document.createElement('div');
  line.className = 'buttons';
  line.append(...children);
  return line;
}

/** Leaves the page alone when nothing changed, so that text can stay selected. */
function setText(element: HTMLElement, text: string): void {
  if (element.textContent !== text) element.textContent = text;
}

// Storage can be blocked. Testing mode then still works, but forgets its values.
function loadValues(): Tuning {
  try {
    return parseSaved(localStorage.getItem(STORAGE_KEY));
  } catch {
    return {};
  }
}

function saveValues(values: Tuning): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(values));
  } catch {
    // Nothing to do.
  }
}
