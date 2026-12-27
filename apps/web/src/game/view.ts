import type { RockType } from '@digdug/config';
import {
  type Action,
  type Buy,
  type GameState,
  type HexId,
  legalActions,
  type PickedTool,
  playerOnTurn,
  toolForDig,
  whyIllegal,
} from '@digdug/core';

/**
 * What the play screen shows of a game, all of it asked of the rules engine:
 * nothing here works out a rule, and no component does either.
 */

/** Every hex the player on turn may dig now, and what each costs: nothing with a tool of their own, or the fee (Q55). */
export function digsNow(state: GameState): ReadonlyMap<HexId, number> {
  const digs = legalActions(state).flatMap((action) => (action.type === 'dig' ? [action.hex] : []));
  return new Map(digs.map((hex) => [hex, (toolForDig(state, hex) as PickedTool).fee]));
}

/** A tool on the market, as the player on turn finds it. */
export interface Offer {
  readonly spot: number;
  readonly rock: RockType;
  readonly price: number;
  /** Every way to buy it now: one with nothing to get rid of, or one for each tool that could go. None with too few coins. */
  readonly purchases: readonly Buy[];
}

/** One for each spot of the market, and null where a tool was bought this turn: the next one is not shown yet (Q51). */
export function offers(state: GameState): (Offer | null)[] {
  const places = playerOnTurn(state).tools.keys();
  const discards = [null, ...places];
  return state.market.map((offer, spot) => {
    if (offer === null) return null;
    const { rock, price } = offer;
    const every = discards.map((discard): Buy => ({ type: 'buy', spot, discard }));
    const purchases = every.filter((purchase) => whyIllegal(state, purchase) === null);
    return { spot, rock, price, purchases };
  });
}

/** Everything the screen lets the player on turn do. A test holds that it is what the rules allow, no more and no less. */
export function offered(state: GameState): Action[] {
  if (state.result !== null) return [];
  return [
    ...Array.from(digsNow(state).keys(), (hex): Action => ({ type: 'dig', hex })),
    ...offers(state).flatMap((offer) => offer?.purchases ?? []),
    { type: 'endTurn' },
  ];
}
