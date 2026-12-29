import type { RockType } from '@digdug/config';
import { cellAt, exposedHexes, type GameState, type HexId, isNugget, neighbours } from '@digdug/core';

/**
 * Whether the game is blocked: no nugget that is left can be reached with the
 * tools in everyone's excavators and those on the market, however many turns it
 * takes (Q62). Only another tool coming onto the market can open the way.
 *
 * It asks which tools there are, not who can pay for them. A player who finds
 * the tool that would help too dear is not blocked by this count.
 */
export function isBlocked(state: GameState): boolean {
  return !nuggetInReach(state, rocksWithATool(state));
}

/** The rocks that some tool clears, in any excavator or on the market. */
function rocksWithATool({ players, market }: GameState): Set<RockType> {
  const owned = players.flatMap(({ tools }) => tools.map(({ rock }) => rock));
  const offered = market.flatMap((offer) => (offer === null ? [] : [offer.rock]));
  return new Set([...owned, ...offered]);
}

/** Whether digging nothing but these rocks, from what is exposed now, ever comes to a nugget. */
function nuggetInReach(state: GameState, rocks: ReadonlySet<RockType>): boolean {
  const { board, empty } = state;
  const canDig = (hex: HexId): boolean => !isNugget(board, hex) && rocks.has(cellAt(board, hex) as RockType);
  const reached = new Set(exposedHexes(state).filter(canDig));
  // A set goes on to what is added to it on the way.
  for (const hex of reached) {
    for (const next of neighbours(board, hex)) {
      if (empty[next]) continue;
      if (isNugget(board, next)) return true;
      if (canDig(next)) reached.add(next);
    }
  }
  return false;
}
