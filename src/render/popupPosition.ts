import { ABILITY_BUTTONS, CASTLES, type Point, ROAD } from './map';

interface Size {
  width: number;
  height: number;
}

const SCREEN = { width: 1280, height: 720 };
/** Below the resources and the clock. */
const TOP = 68;
const MARGIN = 4;

/**
 * The top left corner for a pop-up next to a place, wherever it hides the least that matters:
 * first the units, then the ability buttons, then the road.
 */
export function popupPosition(place: Point, size: Size, units: readonly Point[]): Point {
  const { width, height } = size;
  const beside = [place.x + 64, place.x - 64 - width].map((x) => ({ x, y: place.y - height / 2 }));
  const aboveOrBelow = [0.5, 0.2, 0.8, 0.97].flatMap((share) =>
    [place.y + 70, place.y - 70 - height].map((y) => ({ x: place.x - width * share, y })),
  );
  const options = [...beside, ...aboveOrBelow].map(({ x, y }) => ({
    x: clamp(x, MARGIN, SCREEN.width - MARGIN - width),
    y: clamp(y, TOP, SCREEN.height - MARGIN - height),
  }));

  const cost = (corner: Point): number => {
    const hides = (point: Point, margin: number): boolean =>
      point.x > corner.x - margin &&
      point.x < corner.x + width + margin &&
      point.y > corner.y - margin &&
      point.y < corner.y + height + margin;
    const count = (points: readonly Point[], margin: number): number =>
      points.filter((point) => hides(point, margin)).length;
    const buttons = ABILITY_BUTTONS.filter(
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
