import type { LowerColumns } from '@digdug/config';

/**
 * The hex grid, with flat sides up (GDD §2, Q17): columns are straight, and
 * every other column sits half a hex lower than its neighbours, so the top
 * edge is uneven.
 *
 * A hex is named by its column, from the left, and its row, from the top of
 * its own column, both from 0. It is held as one number, its id, which is its
 * place in the board's cells: `row * width + column`.
 */
export interface Grid {
  /** Columns (`board_width`). */
  readonly width: number;
  /** Hexes in each column (`board_height`). */
  readonly height: number;
  /** Which columns sit half a hex lower (Q41). */
  readonly lowerColumns: LowerColumns;
}

export type HexId = number;

export function hexCount({ width, height }: Grid): number {
  return width * height;
}

/** Every hex, in the order of its id: row by row, from the top left. */
export function allHexes(grid: Grid): HexId[] {
  const hexes: HexId[] = [];
  for (let hex = 0; hex < hexCount(grid); hex++) hexes.push(hex);
  return hexes;
}

export function colOf({ width }: Grid, hex: HexId): number {
  return hex % width;
}

export function rowOf({ width }: Grid, hex: HexId): number {
  return Math.floor(hex / width);
}

/** The hex in a column and a row; it refuses one that is off the board. */
export function hexId(grid: Grid, col: number, row: number): HexId {
  if (!onBoard(grid, col, row)) {
    throw new RangeError(`no hex at column ${col}, row ${row} of a board ${grid.width} by ${grid.height}`);
  }
  return row * grid.width + col;
}

function onBoard({ width, height }: Grid, col: number, row: number): boolean {
  return Number.isInteger(col) && Number.isInteger(row) && col >= 0 && col < width && row >= 0 && row < height;
}

/**
 * Whether a column sits half a hex lower. Counting the leftmost column as the
 * first, `'even'` lowers the second, the fourth and so on, and `'odd'` the
 * first, the third and so on (Q41).
 */
export function isLowered({ lowerColumns }: Grid, col: number): boolean {
  return (col % 2 === 1) === (lowerColumns === 'even');
}

/** How far down a hex lies, counted in half hexes. */
function halvesDown(grid: Grid, hex: HexId): number {
  return 2 * rowOf(grid, hex) + (isLowered(grid, colOf(grid, hex)) ? 1 : 0);
}

/** The hexes a hex touches: six, or fewer at the edges of the board. The rules ask this more than anything else. */
export function neighbours(grid: Grid, hex: HexId): HexId[] {
  const { width } = grid;
  const count = hexCount(grid);
  const col = colOf(grid, hex);
  // A lowered hex touches, in each column beside it, the hex of its own row
  // and the one below; a high hex, the one of its own row and the one above.
  const beside = isLowered(grid, col) ? hex + width : hex - width;
  const besideOnBoard = beside >= 0 && beside < count;
  const found: HexId[] = [];
  if (hex >= width) found.push(hex - width);
  if (hex + width < count) found.push(hex + width);
  if (col > 0) {
    found.push(hex - 1);
    if (besideOnBoard) found.push(beside - 1);
  }
  if (col < width - 1) {
    found.push(hex + 1);
    if (besideOnBoard) found.push(beside + 1);
  }
  return found;
}

/** Steps of the shortest walk from one hex to another; hexes that touch are 1 apart. */
export function distance(grid: Grid, a: HexId, b: HexId): number {
  const across = Math.abs(colOf(grid, a) - colOf(grid, b));
  const down = Math.abs(halvesDown(grid, a) - halvesDown(grid, b));
  // Each step sideways also covers one half hex up or down.
  return across + Math.max(0, (down - across) / 2);
}

/** Every other hex at most `steps` away. */
export function hexesWithin(grid: Grid, hex: HexId, steps: number): HexId[] {
  const col = colOf(grid, hex);
  const down = halvesDown(grid, hex);
  const found: HexId[] = [];
  for (let c = Math.max(0, col - steps); c <= Math.min(grid.width - 1, col + steps); c++) {
    // How many half hexes up and down `steps` still reaches in this column.
    // Both ends come out whole: the two columns lie half a hex apart exactly
    // when an odd number of columns separates them.
    const reach = 2 * steps - Math.abs(c - col);
    const middle = down - (isLowered(grid, c) ? 1 : 0);
    const last = Math.min(grid.height - 1, (middle + reach) / 2);
    for (let row = Math.max(0, (middle - reach) / 2); row <= last; row++) {
      const other = row * grid.width + c;
      if (other !== hex) found.push(other);
    }
  }
  return found;
}

/** The surface: the top hex of every column, the lowered ones included (GDD §2). */
export function surface(grid: Grid): HexId[] {
  return Array.from({ length: grid.width }, (_, col) => hexId(grid, col, 0));
}

/** Half the height of a hex whose corners lie 1 from its middle. */
const HALF_HEIGHT = Math.sqrt(3) / 2;

/**
 * Where the middle of a hex lies, from the board's top left corner, in units
 * of the distance from a hex's middle to its corners.
 */
export function centre(grid: Grid, hex: HexId): { readonly x: number; readonly y: number } {
  return { x: 1 + 1.5 * colOf(grid, hex), y: HALF_HEIGHT * (1 + halvesDown(grid, hex)) };
}

/** How much room the whole board takes, in the units of `centre`. */
export function extent({ width, height }: Grid): { readonly width: number; readonly height: number } {
  return { width: 1.5 * width + 0.5, height: HALF_HEIGHT * (2 * height + 1) };
}

/** How deep the middle of a hex lies, as a share of the board's depth. */
export function depthShare(grid: Grid, hex: HexId): number {
  return centre(grid, hex).y / extent(grid).height;
}
