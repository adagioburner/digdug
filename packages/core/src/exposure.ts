import { isNugget } from './board.ts';
import { allHexes, type HexId, neighbours, rowOf } from './hex.ts';
import type { GameState } from './state.ts';

/**
 * Whether a hex is exposed: it holds rock, and it is on the surface or touches
 * an empty hex (GDD §4). Every empty hex was exposed itself, or held a nugget
 * beside one that was, so touching one is being reachable from the surface.
 */
export function isExposed({ board, empty }: GameState, hex: HexId): boolean {
  if (empty[hex] !== false || isNugget(board, hex)) return false;
  // The surface is the top hex of every column, the lowered ones included (Q2, Q17).
  return rowOf(board, hex) === 0 || neighbours(board, hex).some((other) => empty[other]);
}

/**
 * Whether digging here keeps this turn's digging in one place: it is the turn's
 * first dig, or it touches a hex emptied earlier in the turn, one where a nugget
 * was included (GDD §4).
 */
export function isInPlace({ board, turn }: GameState, hex: HexId): boolean {
  return turn.cleared.length === 0 || neighbours(board, hex).some((other) => turn.cleared.includes(other));
}

/** Every exposed hex, in the order of their ids. */
export function exposedHexes(state: GameState): HexId[] {
  return allHexes(state.board).filter((hex) => isExposed(state, hex));
}

/** Every hex the next dig of this turn may clear, given a tool for its rock, in the order of their ids. */
export function diggableHexes(state: GameState): HexId[] {
  const { board, turn } = state;
  if (turn.cleared.length === 0) return exposedHexes(state);
  // After the first dig only the hexes around the turn's own can be, so there is no need to look at the whole board.
  const around = new Set(turn.cleared.flatMap((hex) => neighbours(board, hex)));
  return [...around].filter((hex) => isExposed(state, hex)).sort((a, b) => a - b);
}
