import { type LowerColumns, ROCK_TYPES, type RockType } from '@digdug/config';

import { allHexes, colOf, type Grid, type HexId, isLowered, rowOf } from './hex.ts';

/** What a hex holds instead of rock. */
export const NUGGET = 'nugget';

/** What a hex holds when the game starts: a rock, or a gold nugget (GDD §2). */
export type Cell = RockType | typeof NUGGET;

/**
 * The board a game is played on, as it is before anyone digs. Nothing in it
 * changes during play: what has been cleared belongs to the state of a game.
 */
export interface Board extends Grid {
  /** What each hex holds, in the order of the hexes' ids. */
  readonly cells: readonly Cell[];
}

export function cellAt(board: Board, hex: HexId): Cell {
  const cell = board.cells[hex];
  if (cell === undefined) throw new RangeError(`no hex ${hex} on a board ${board.width} by ${board.height}`);
  return cell;
}

export function isNugget(board: Board, hex: HexId): boolean {
  return cellAt(board, hex) === NUGGET;
}

/** The hexes that hold a nugget. */
export function nuggets(board: Board): HexId[] {
  return allHexes(board).filter((hex) => isNugget(board, hex));
}

/** The two letters each kind of hex is written with: the start of a rock's name, and gold's sign. */
const CODES: Readonly<Record<Cell, string>> = {
  ...(Object.fromEntries(ROCK_TYPES.map((rock) => [rock, rock.slice(0, 2)])) as Record<RockType, string>),
  [NUGGET]: 'Au',
};
const CELLS = new Map(Object.entries(CODES).map(([cell, code]) => [code, cell as Cell]));

/** Characters a column takes in the text: two letters and a space. */
const COLUMN = 3;

/**
 * A board as text, the way it lies. Each row of hexes takes two lines, the high
 * columns on the first and the lowered ones on the second:
 *
 * ```
 * sa    cl    Au
 *    sa    cl    ic
 * ```
 *
 * A hex touches the hexes two lines above and below it in its own column, and
 * the four beside it on the lines just above and just below.
 */
export function boardToText(board: Board): string {
  const lines: string[] = [];
  for (let row = 0; row < board.height; row++) {
    for (const lowered of [false, true]) {
      let line = '';
      for (let col = 0; col < board.width; col++) {
        const code = isLowered(board, col) === lowered ? CODES[cellAt(board, row * board.width + col)] : '';
        line += code.padEnd(COLUMN);
      }
      lines.push(line.trimEnd());
    }
  }
  return `${lines.join('\n')}\n`;
}

/** A line of a board's text, and where it stands in it, for messages. */
interface Line {
  readonly number: number;
  /** What each column on the line holds, by column. */
  readonly cells: ReadonlyMap<number, Cell>;
}

/**
 * The board that `boardToText` wrote. Empty lines and lines that start with
 * `#` are left out, so a file can say what its board is. Which columns are
 * lowered is read from the text: they stand on the second line of each row.
 */
export function boardFromText(text: string): Board {
  const lines = text
    .split('\n')
    .map((line, i): [string, number] => [line.trimEnd(), i + 1])
    .filter(([line]) => line !== '' && !line.startsWith('#'))
    .map(([line, number]) => readLine(line, number));

  const [first, second] = lines;
  if (first === undefined || second === undefined) throw new SyntaxError('a board needs at least two lines');
  const [firstCol] = first.cells.keys();
  const lowerColumns: LowerColumns = (firstCol as number) % 2 === 0 ? 'even' : 'odd';
  const width = Math.max(...first.cells.keys(), ...second.cells.keys()) + 1;
  if (lines.length % 2 === 1) throw new SyntaxError('a board has two lines for each row, and this has an odd number');

  const grid: Grid = { width, height: lines.length / 2, lowerColumns };
  const cells = allHexes(grid).map((hex): Cell => {
    const col = colOf(grid, hex);
    const { number, cells } = lines[2 * rowOf(grid, hex) + (isLowered(grid, col) ? 1 : 0)] as Line;
    const cell = cells.get(col);
    if (cell === undefined) throw new SyntaxError(`line ${number} has nothing for column ${col + 1}`);
    return cell;
  });

  // Every hex is there; now nothing else may be.
  for (const [i, { number, cells: held }] of lines.entries()) {
    const extra = [...held.keys()].find((col) => col >= width || isLowered(grid, col) !== (i % 2 === 1));
    if (extra !== undefined) throw new SyntaxError(`line ${number} has a hex for column ${extra + 1}, which is not on it`);
  }
  return { ...grid, cells };
}

function readLine(line: string, number: number): Line {
  const cells = new Map<number, Cell>();
  for (const match of line.matchAll(/\S+/g)) {
    const cell = CELLS.get(match[0]);
    if (cell === undefined) throw new SyntaxError(`line ${number} has “${match[0]}”, which is no rock and no nugget`);
    if (match.index % COLUMN !== 0) throw new SyntaxError(`line ${number} has “${match[0]}” between two columns`);
    cells.set(match.index / COLUMN, cell);
  }
  return { number, cells };
}
