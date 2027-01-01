/** What a player chose on the start screen. The calm version is in `effects/calm.ts`. */
export interface Settings {
  opponent: 'gentle' | 'usual';
  sound: boolean;
  drums: boolean;
  /** Whether the next match shows hints. Turns itself off after a match. */
  hints: boolean;
}

/** For someone who has never played. */
export const FIRST_SETTINGS: Readonly<Settings> = {
  opponent: 'gentle',
  sound: true,
  drums: true,
  hints: true,
};

const KEY = 'ancient-war.settings';

/** Reads what was saved, and takes the first settings for everything that is missing or broken. */
export function parseSettings(saved: string | null): Settings {
  const settings = { ...FIRST_SETTINGS };
  let parsed: unknown;
  try {
    parsed = JSON.parse(saved ?? '{}');
  } catch {
    return settings;
  }
  if (typeof parsed !== 'object' || parsed === null) return settings;
  const values = new Map<string, unknown>(Object.entries(parsed));
  const opponent = values.get('opponent');
  if (opponent === 'gentle' || opponent === 'usual') settings.opponent = opponent;
  for (const name of ['sound', 'drums', 'hints'] as const) {
    const value = values.get(name);
    if (typeof value === 'boolean') settings[name] = value;
  }
  return settings;
}

let current: Settings | null = null;

export function settings(): Readonly<Settings> {
  if (current !== null) return current;
  let saved: string | null = null;
  try {
    saved = localStorage.getItem(KEY);
  } catch {
    // Storage can be blocked. The choices then last until the page closes.
  }
  return (current = parseSettings(saved));
}

export function changeSettings(changes: Partial<Settings>): void {
  current = { ...settings(), ...changes };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    // See above.
  }
}
