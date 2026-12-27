import { type Board, centre, extent, type Grid, type HexId, neighbours } from '@digdug/core';

/** How many of the drawing's units a hex measures from its middle to a corner. */
export const CORNER = 20;

const HALF_HEIGHT = Math.sqrt(3) / 2;

/** The six corners of a hex around its middle, clockwise from the right. */
const CORNERS = [
  [1, 0],
  [0.5, HALF_HEIGHT],
  [-0.5, HALF_HEIGHT],
  [-1, 0],
  [-0.5, -HALF_HEIGHT],
  [0.5, -HALF_HEIGHT],
] as const;

/** A point of the drawing. */
function point(x: number, y: number): string {
  return `${round(x * CORNER)},${round(y * CORNER)}`;
}

/** Two decimals are finer than any screen, and keep the page small. */
function round(value: number): number {
  return Math.round(value * 100) / 100;
}

/** The size of the whole drawing. */
export function drawingSize(grid: Grid): { readonly width: number; readonly height: number } {
  const { width, height } = extent(grid);
  return { width: round(width * CORNER), height: round(height * CORNER) };
}

/** Where the middle of a hex is drawn. */
export function middleOf(grid: Grid, hex: HexId): { readonly x: number; readonly y: number } {
  const { x, y } = centre(grid, hex);
  return { x: round(x * CORNER), y: round(y * CORNER) };
}

/** The corners of a hex, as the points of an SVG polygon. */
export function hexPoints(grid: Grid, hex: HexId): string {
  const { x, y } = centre(grid, hex);
  return CORNERS.map(([dx, dy]) => point(x + dx, y + dy)).join(' ');
}

/** Rings just inside some hexes, `size` of a hex wide, so that those of two neighbours do not touch: an SVG path. */
export function rings(grid: Grid, hexes: Iterable<HexId>, size: number): string {
  return Array.from(hexes, (hex) => {
    const { x, y } = centre(grid, hex);
    return `M${CORNERS.map(([dx, dy]) => point(x + size * dx, y + size * dy)).join('L')}Z`;
  }).join('');
}

/** The line around a group of hexes: every side that no other hex of the group shares, as an SVG path. */
export function outline(board: Board, hexes: readonly HexId[]): string {
  const group = new Set(hexes);
  return hexes
    .flatMap((hex) => {
      const { x, y } = centre(board, hex);
      const shared = new Set(
        neighbours(board, hex)
          .filter((other) => group.has(other))
          .map((other) => {
            const to = centre(board, other);
            return sideTowards(to.x - x, to.y - y);
          }),
      );
      return CORNERS.flatMap(([dx, dy], side) => {
        if (shared.has(side)) return [];
        const [nx, ny] = CORNERS[(side + 1) % 6] as readonly [number, number];
        return [`M${point(x + dx, y + dy)}L${point(x + nx, y + ny)}`];
      });
    })
    .join('');
}

/** Which side of a hex faces a direction: side 0 is between the first two corners, and so on. */
function sideTowards(dx: number, dy: number): number {
  const degrees = (Math.atan2(dy, dx) * 180) / Math.PI;
  return (Math.round((degrees - 30) / 60) + 6) % 6;
}
