/** How long the part that was just lost stays, and how long it then takes to slide away. */
const STAYS_MS = 300;
const SLIDES_MS = 220;
/** How fast a bar grows while its unit heals, in shares of the whole bar per second. */
const HEALS = 0.5;

/** What a health bar shows, as shares of full health. */
export interface HealthTrail {
  /** Drops at once, and grows smoothly. */
  shown: number;
  /** Up to here the bar is pale: what was lost a moment ago. Never below `shown`. */
  pale: number;
  /** Milliseconds until the pale part begins to slide, and how much slides per second. */
  stays: number;
  speed: number;
}

export const startTrail = (health: number): HealthTrail => ({
  shown: health,
  pale: health,
  stays: 0,
  speed: 0,
});

/** `health` is the share that is left now, and `elapsed` the time since the last frame. */
export function followHealth(trail: HealthTrail, health: number, elapsed: number): HealthTrail {
  const { shown, pale } = trail;
  if (health < shown) {
    // Several hits in a row add up in the pale part.
    return { shown: health, pale, stays: STAYS_MS, speed: 0 };
  }
  const grown = Math.min(health, shown + (HEALS * elapsed) / 1000);
  const stays = Math.max(0, trail.stays - elapsed);
  if (stays > 0 || pale <= grown) {
    return { shown: grown, pale: Math.max(pale, grown), stays, speed: 0 };
  }
  const speed = trail.speed || ((pale - grown) * 1000) / SLIDES_MS;
  return { shown: grown, pale: Math.max(grown, pale - (speed * elapsed) / 1000), stays, speed };
}
