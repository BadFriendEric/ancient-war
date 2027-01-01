import type { DrawnStyle } from '../render/fileArt';

interface Choice {
  /** What the address and the list in testing mode call it. */
  id: string;
  name: string;
  load: () => Promise<DrawnStyle>;
}

/** Other styles that the game draws itself. Each is a separate file, only loaded when chosen. */
export const DRAWN_STYLES: readonly Choice[] = [
  {
    id: 'beast-cloaks-2',
    name: 'Beast Cloaks 2 (drawn by the game)',
    load: async () => (await import('../render/drawings/fine/set')).FINE,
  },
];
