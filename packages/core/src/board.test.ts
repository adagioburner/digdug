import { LOWER_COLUMNS, ROCK_TYPES } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { type Board, boardFromText, boardToText, type Cell, cellAt, NUGGET, nuggets } from './board.ts';
import { hexId } from './hex.ts';

/** A board 5 wide and 3 deep that holds every rock and two nuggets that touch. */
const SMALL: Board = {
  width: 5,
  height: 3,
  lowerColumns: 'even',
  cells: [
    'sand', 'clay', 'nugget', 'sand', 'ice',
    'limestone', 'clay', 'nugget', 'slate', 'ice',
    'granite', 'basalt', 'slate', 'slate', 'granite',
  ],
};

const SMALL_TEXT = `\
sa    Au    ic
   cl    sa
li    Au    ic
   cl    sl
gr    sl    gr
   ba    sl
`;

describe('a board as text', () => {
  it('is drawn the way it lies, high columns above lowered ones', () => {
    expect(boardToText(SMALL)).toBe(SMALL_TEXT);
    expect(boardToText({ ...SMALL, lowerColumns: 'odd' })).toBe(`\
   cl    sa
sa    Au    ic
   cl    sl
li    Au    ic
   ba    sl
gr    sl    gr
`);
  });

  it('reads back as the same board', () => {
    for (const lowerColumns of LOWER_COLUMNS) {
      const board = { ...SMALL, lowerColumns };
      expect(boardFromText(boardToText(board))).toEqual(board);
    }
  });

  it('may have comments and empty lines around it', () => {
    expect(boardFromText(`# a board\n\n${SMALL_TEXT}\n# the end\n`)).toEqual(SMALL);
  });

  it('writes every kind of hex with two letters of its own', () => {
    const kinds: readonly Cell[] = [...ROCK_TYPES, NUGGET];
    const written = kinds.map((cell) => boardToText({ width: 2, height: 1, lowerColumns: 'even', cells: [cell, cell] }));
    expect(new Set(written).size).toBe(kinds.length);
  });

  it.each([
    ['', 'at least two lines'],
    ['sa    Au    ic', 'at least two lines'],
    [`${SMALL_TEXT}sa    sa    sa`, 'an odd number'],
    [SMALL_TEXT.replace('ba', '  '), 'line 6 has nothing for column 2'],
    [SMALL_TEXT.replace('ba', 'xx'), 'line 6 has “xx”'],
    [SMALL_TEXT.replace('   ba', '  ba '), 'line 6 has “ba” between two columns'],
    [SMALL_TEXT.replace('gr    sl    gr', 'gr sl sl    gr'), 'line 5 has a hex for column 2'],
    [SMALL_TEXT.replace('ba    sl', 'ba    sl    sl'), 'line 6 has a hex for column 6'],
  ])('refuses %j', (text, message) => {
    expect(() => boardFromText(text)).toThrow(SyntaxError);
    expect(() => boardFromText(text)).toThrow(message);
  });
});

describe('cellAt and nuggets', () => {
  it('find what a hex holds', () => {
    expect(cellAt(SMALL, hexId(SMALL, 4, 0))).toBe('ice');
    expect(nuggets(SMALL)).toEqual([hexId(SMALL, 2, 0), hexId(SMALL, 2, 1)]);
  });

  it('refuse a hex that is not on the board', () => {
    expect(() => cellAt(SMALL, 15)).toThrow(RangeError);
  });
});
