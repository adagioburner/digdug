import { cellAt, codeOfCell } from './board.ts';
import { layOut } from './layout.ts';
import type { GameState } from './state.ts';

/** How an empty hex is written. */
export const EMPTY_CODE = '..';

/** The board as it stands in a game, drawn as `boardToText` draws it, with `..` for an empty hex. */
export function positionToText({ board, empty }: Pick<GameState, 'board' | 'empty'>): string {
  return layOut(board, (hex) => (empty[hex] ? EMPTY_CODE : codeOfCell(cellAt(board, hex))));
}
