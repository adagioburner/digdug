import type { RockType } from '@digdug/config';
import {
  type Action,
  allHexes,
  type Buy,
  cellAt,
  type GameState,
  type HexId,
  legalActions,
  NUGGET,
  type PickedTool,
  playerOnTurn,
  type Refusal,
  toolForDig,
  toolForRock,
  whyIllegal,
  whyNoTool,
} from '@digdug/core';

/**
 * What the play screen shows of a game, all of it asked of the rules engine:
 * nothing here works out a rule, and no component does either.
 */

/** What a player sees on tapping a hex. */
export type Sight =
  | { readonly kind: 'empty' }
  | { readonly kind: 'nugget'; readonly coins: number }
  /** `refusal` is null when the hex can be dug now. `tool` is what the dig takes, if there is one for the rock. */
  | { readonly kind: 'rock'; readonly rock: RockType; readonly tool: PickedTool | null; readonly refusal: Refusal | null };

export function sightOf(state: GameState, hex: HexId): Sight {
  const cell = cellAt(state.board, hex);
  if (state.empty[hex]) return { kind: 'empty' };
  if (cell === NUGGET) return { kind: 'nugget', coins: state.rules.nugget_reward };
  return { kind: 'rock', rock: cell, tool: toolForDig(state, hex), refusal: whyIllegal(state, { type: 'dig', hex }) };
}

/** Every hex the player on turn may dig now. */
export function digsNow(state: GameState): HexId[] {
  return legalActions(state).flatMap((action) => (action.type === 'dig' ? [action.hex] : []));
}

/** The hexes to mark on the board (Q55): where a turn that has begun to dig can go on. */
export function nextDigs(state: GameState): HexId[] {
  return state.turn.cleared.length === 0 ? [] : digsNow(state);
}

/** What digging a rock takes now, wherever it lies. */
export interface RockCost {
  readonly rock: RockType;
  readonly tool: PickedTool | null;
  /** Null when there is a tool for it and the coins to use it. */
  readonly refusal: Refusal | null;
}

/** One for each rock of the game, from the top of the board down (Q55). */
export function rockCosts(state: GameState): RockCost[] {
  return state.rules.rock_types.map((rock) => ({ rock, tool: toolForRock(state, rock), refusal: whyNoTool(state, rock) }));
}

/** A tool on the market, as the player on turn finds it. */
export interface Offer {
  readonly spot: number;
  readonly rock: RockType;
  readonly price: number;
  /** Every way to buy it now: one with nothing to get rid of, or one for each tool that could go. */
  readonly purchases: readonly Buy[];
  /** Why it cannot be bought, or null when it can. */
  readonly refusal: Refusal | null;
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
    const refusal = purchases.length > 0 ? null : whyIllegal(state, { type: 'buy', spot, discard: null });
    return { spot, rock, price, purchases, refusal };
  });
}

/** Everything the screen lets the player on turn do. A test holds that it is what the rules allow, no more and no less. */
export function offered(state: GameState): Action[] {
  if (state.result !== null) return [];
  const digs = allHexes(state.board).filter((hex) => {
    const sight = sightOf(state, hex);
    return sight.kind === 'rock' && sight.refusal === null;
  });
  return [
    ...digs.map((hex): Action => ({ type: 'dig', hex })),
    ...offers(state).flatMap((offer) => offer?.purchases ?? []),
    { type: 'endTurn' },
  ];
}
