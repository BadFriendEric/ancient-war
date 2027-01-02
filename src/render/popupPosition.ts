import { CASTLES, type Point, POWER_ROW, ROAD } from './map';

interface Size {
  width: number;
  height: number;
}

const SCREEN = { width: 1280, height: 720 };
/** Below the resources and the clock. */
const TOP = 68;
const MARGIN = 4;
/** The button to pause, in the corner below the clock, stays free and easy to tap. */
const PAUSE = { left: 1170, bottom: 164 };

/** Where a power can be, counted from the right. */
const POWERS = Array.from({ length: POWER_ROW.most }, (_, i) => ({
  x: POWER_ROW.right - POWER_ROW.width - i * (POWER_ROW.width + POWER_ROW.gap),
  y: POWER_ROW.y,
  width: POWER_ROW.width,
  height: POWER_ROW.height,
}));

/**
 * The top left corner for a pop-up next to a place, wherever it hides the least that matters:
 * first the units, then the row with your powers, then the road.
 */
export function popupPosition(place: Point, size: Size, units: readonly Point[]): Point {
  const { width, height } = size;
  const beside = [place.x + 64, place.x - 64 - width].map((x) => ({ x, y: place.y - height / 2 }));
  const aboveOrBelow = [0.5, 0.2, 0.8, 0.97].flatMap((share) =>
    [place.y + 70, place.y - 70 - height].map((y) => ({ x: place.x - width * share, y })),
  );
  // Ends just before a power, for a place close to them.
  const beforePowers = POWERS.map(({ x }) => ({ x: x - MARGIN - width, y: place.y + 70 }));
  const options = [...beside, ...aboveOrBelow, ...beforePowers].map((corner) => {
    const y = clamp(corner.y, TOP, SCREEN.height - MARGIN - height);
    const right = y < PAUSE.bottom ? PAUSE.left : SCREEN.width - MARGIN;
    return { x: clamp(corner.x, MARGIN, right - width), y };
  });

  const cost = (corner: Point): number => {
    const hides = (point: Point, margin: number): boolean =>
      point.x > corner.x - margin &&
      point.x < corner.x + width + margin &&
      point.y > corner.y - margin &&
      point.y < corner.y + height + margin;
    const count = (points: readonly Point[], margin: number): number =>
      points.filter((point) => hides(point, margin)).length;
    const buttons = POWERS.filter(
      (button) =>
        button.x < corner.x + width &&
        button.x + button.width > corner.x &&
        button.y < corner.y + height &&
        button.y + button.height > corner.y,
    );
    return (
      count([place], 40) * 10_000 +
      count(units, 25) * 1000 +
      buttons.length * 700 +
      count(ROAD, 0) +
      count(CASTLES, 40) * 100
    );
  };
  return options.reduce((best, option) => (cost(option) < cost(best) ? option : best));
}

function clamp(value: number, low: number, high: number): number {
  return Math.max(low, Math.min(high, value));
}
