import { type Action, type GameState, isNugget, passEndsTheGame, type Rng } from '@digdug/core';

import { actionsOf, waysToNuggets } from './ways.ts';
import { pays } from './weigh.ts';

export interface ImagineNumbers {
  /** The most digs in a run to a nugget. */
  readonly runDigsMax: number;
  /** A player picks at random among this many nuggets, the cheapest that pay. */
  readonly imaginedChoices: number;
}

const END_TURN: readonly Action[] = [{ type: 'endTurn' }];

/**
 * What a player in an imagined game does next, whoever they are: the others,
 * and the computer itself once the game has run past its tree (Q33, part b).
 * They are asked again until their turn ends.
 */
export function imagine(state: GameState, rng: Rng, { runDigsMax, imaginedChoices }: ImagineNumbers): readonly Action[] {
  // 1. A pass that ends the game and wins it.
  if (passEndsTheGame(state) && isAhead(state)) return END_TURN;
  // 2. A nugget that pays for itself.
  const ways = waysToNuggets(state, runDigsMax);
  const paying = ways.filter((way) => pays(state, way)).slice(0, imaginedChoices);
  if (paying.length > 0) return actionsOf(state, rng.pick(paying));
  // 3. With none that does, whoever is ahead lets the others pay to go on. They take one nugget a turn at a loss.
  const [cheapest] = ways;
  if (cheapest !== undefined && !isAhead(state) && !hasCollected(state)) return actionsOf(state, cheapest);
  return END_TURN;
}

/** Whether the player on turn has more money than anyone else. */
function isAhead({ players, onTurn }: GameState): boolean {
  const own = players[onTurn]?.money ?? 0;
  return players.every(({ money }, seat) => seat === onTurn || money < own);
}

/** Whether the player on turn has collected a nugget this turn. */
function hasCollected({ board, turn }: GameState): boolean {
  return turn.cleared.some((hex) => isNugget(board, hex));
}
