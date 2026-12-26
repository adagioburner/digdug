import { ROCK_TYPES, type RockType } from '@digdug/config';

import { allHexes, type Grid, type HexId } from './hex.ts';
import { layOut, readLaidOut } from './layout.ts';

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

export function codeOfCell(cell: Cell): string {
  return CODES[cell];
}

export function cellOfCode(code: string): Cell | undefined {
  return CELLS.get(code);
}

/** A board as text, the way it lies (layout.ts). */
export function boardToText(board: Board): string {
  return layOut(board, (hex) => codeOfCell(cellAt(board, hex)));
}

/** The board that `boardToText` wrote. */
export function boardFromText(text: string): Board {
  const { grid, held } = readLaidOut(text, cellOfCode);
  return { ...grid, cells: held };
}
