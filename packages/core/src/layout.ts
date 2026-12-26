import type { LowerColumns } from '@digdug/config';

import { allHexes, colOf, type Grid, type HexId, isLowered, rowOf } from './hex.ts';

/**
 * The shape a board is written in as text, the way it lies. Each row of hexes
 * takes two lines, the high columns on the first and the lowered ones on the
 * second:
 *
 * ```
 * sa    cl    Au
 *    sa    cl    ic
 * ```
 *
 * A hex touches the hexes two lines above and below it in its own column, and
 * the four beside it on the lines just above and just below.
 */

/** Characters a column takes in the text: two letters and a space. */
const COLUMN = 3;

/** The text of a grid, with two letters for each hex. */
export function layOut(grid: Grid, codeOf: (hex: HexId) => string): string {
  const lines: string[] = [];
  for (let row = 0; row < grid.height; row++) {
    for (const lowered of [false, true]) {
      let line = '';
      for (let col = 0; col < grid.width; col++) {
        line += (isLowered(grid, col) === lowered ? codeOf(row * grid.width + col) : '').padEnd(COLUMN);
      }
      lines.push(line.trimEnd());
    }
  }
  return `${lines.join('\n')}\n`;
}

/** A line of the text, and where it stands in it, for messages. */
interface Line<T> {
  readonly number: number;
  /** What each column on the line holds, by column. */
  readonly held: ReadonlyMap<number, T>;
}

/**
 * What `layOut` wrote: the grid, and what each hex holds in the order of the
 * hexes' ids. Empty lines and lines that start with `#` are left out, so a file
 * can say what it is. Which columns are lowered is read from the text: they
 * stand on the second line of each row.
 */
export function readLaidOut<T>(text: string, read: (code: string) => T | undefined): { grid: Grid; held: T[] } {
  const lines = text
    .split('\n')
    .map((line, i): [string, number] => [line.trimEnd(), i + 1])
    .filter(([line]) => line !== '' && !line.startsWith('#'))
    .map(([line, number]) => readLine(line, number, read));

  const [first, second] = lines;
  if (first === undefined || second === undefined) throw new SyntaxError('a board needs at least two lines');
  const [firstCol] = first.held.keys();
  const lowerColumns: LowerColumns = (firstCol as number) % 2 === 0 ? 'even' : 'odd';
  const width = Math.max(...first.held.keys(), ...second.held.keys()) + 1;
  if (lines.length % 2 === 1) throw new SyntaxError('a board has two lines for each row, and this has an odd number');

  const grid: Grid = { width, height: lines.length / 2, lowerColumns };
  const held = allHexes(grid).map((hex): T => {
    const col = colOf(grid, hex);
    const line = lines[2 * rowOf(grid, hex) + (isLowered(grid, col) ? 1 : 0)] as Line<T>;
    const found = line.held.get(col);
    if (found === undefined) throw new SyntaxError(`line ${line.number} has nothing for column ${col + 1}`);
    return found;
  });

  // Every hex is there; now nothing else may be.
  for (const [i, line] of lines.entries()) {
    const extra = [...line.held.keys()].find((col) => col >= width || isLowered(grid, col) !== (i % 2 === 1));
    if (extra !== undefined) {
      throw new SyntaxError(`line ${line.number} has a hex for column ${extra + 1}, which is not on it`);
    }
  }
  return { grid, held };
}

function readLine<T>(line: string, number: number, read: (code: string) => T | undefined): Line<T> {
  const held = new Map<number, T>();
  for (const match of line.matchAll(/\S+/g)) {
    const found = read(match[0]);
    if (found === undefined) throw new SyntaxError(`line ${number} has “${match[0]}”, which is no rock and no nugget`);
    if (match.index % COLUMN !== 0) throw new SyntaxError(`line ${number} has “${match[0]}” between two columns`);
    held.set(match.index / COLUMN, found);
  }
  return { number, held };
}
