import { checkStat, DEFAULT_RULES, readStat, TUNABLES, type Tuning } from '../sim';

export function defaultOf(path: string): number {
  return readStat(DEFAULT_RULES, path);
}

/** The values that differ from the defaults, in the order of the panel. */
export function changedValues(values: Readonly<Tuning>): Tuning {
  return Object.fromEntries(
    TUNABLES.flatMap(({ path }) => {
      const value = values[path];
      return value === undefined || value === defaultOf(path) ? [] : [[path, value] as const];
    }),
  );
}

/** Reads saved values. Drops those that are not allowed, because the rules may have changed. */
export function parseSaved(json: string | null): Tuning {
  if (json === null) return {};
  try {
    const saved: unknown = JSON.parse(json);
    if (typeof saved !== 'object' || saved === null) return {};
    const allowed = Object.entries(saved).filter(
      ([path, value]) => checkStat(path, value) === null,
    );
    return changedValues(Object.fromEntries<number>(allowed));
  } catch {
    return {};
  }
}

/** The file that `npm run tune` reads. */
export function exportJson(values: Readonly<Tuning>): string {
  return `${JSON.stringify(changedValues(values), null, 2)}\n`;
}
