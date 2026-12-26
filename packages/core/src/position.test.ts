import { describe, expect, it } from 'vitest';

import { boardToText } from './board.ts';
import { positionToText } from './position.ts';
import { digs, gameOn, play } from './testing.ts';

const HALF_DUG = `\
sa    ..    sa
   cl    ..
sa    ..    Au
   ba    gr
`;

describe('positionToText', () => {
  it('draws empty hexes as dots, and everything else as the board does', () => {
    expect(positionToText(gameOn(HALF_DUG))).toBe(HALF_DUG);
  });

  it('is the board’s own text before anyone digs, and changes as they do', () => {
    const text = HALF_DUG.replaceAll('..', 'sa');
    const state = gameOn(text);
    expect(positionToText(state)).toBe(boardToText(state.board));
    expect(positionToText(play(state, digs(1, 1)).state)).toBe(text.replace('sa', '..'));
  });
});
