import type { RockType } from '@digdug/config';

import { NUGGET } from './board.ts';
import type { Action, Buy, Dig } from './actions.ts';
import { diggableHexes, isExposed, isInPlace } from './exposure.ts';
import type { HexId } from './hex.ts';
import type { GameState, Player, Seat } from './state.ts';

/** Why the rules refuse an action. */
export type Refusal =
  | 'the game is over'
  | 'there is no such hex'
  | 'the hex is already empty'
  | 'no tool digs a nugget'
  | 'the hex is not exposed'
  | 'the hex does not touch what was cleared this turn'
  | 'nobody has a tool for this rock'
  | 'every tool for this rock was already used this turn'
  | 'too few coins for the fee'
  | 'there is no such spot on the market'
  | 'the tool there was bought this turn'
  | 'no more tools can be bought this turn'
  | 'too few coins for the price'
  | 'the excavator is full, so a tool has to go first'
  | 'the excavator has room, so no tool has to go'
  | 'there is no such tool';

/** Why the player on turn may not do this now, or null if they may. */
export function whyIllegal(state: GameState, action: Action): Refusal | null {
  if (state.result !== null) return 'the game is over';
  switch (action.type) {
    case 'dig':
      return whyNoDig(state, action);
    case 'buy':
      return whyNoPurchase(state, action);
    case 'endTurn':
      return null;
  }
}

/** GDD §3 to §5. */
function whyNoDig(state: GameState, { hex }: Dig): Refusal | null {
  const cell = state.board.cells[hex];
  if (cell === undefined) return 'there is no such hex';
  if (state.empty[hex]) return 'the hex is already empty';
  if (cell === NUGGET) return 'no tool digs a nugget';
  if (!isExposed(state, hex)) return 'the hex is not exposed';
  if (!isInPlace(state, hex)) return 'the hex does not touch what was cleared this turn';
  const picked = toolForDig(state, hex);
  if (picked === null) {
    const anyone = state.players.some(({ tools }) => tools.some(({ rock }) => rock === cell));
    return anyone ? 'every tool for this rock was already used this turn' : 'nobody has a tool for this rock';
  }
  return playerOnTurn(state).money < picked.fee ? 'too few coins for the fee' : null;
}

/** The players in the order a dig looks for a tool: the one on turn, then the others round in turn order (GDD §4). */
function ownersInOrder({ players, onTurn }: GameState): Seat[] {
  return players.map((_, i) => (onTurn + i) % players.length);
}

/** What the player on turn pays for a dig with a tool of this owner's: nothing with their own (GDD §4). */
function feeTo({ onTurn, rules }: GameState, owner: Seat): number {
  return owner === onTurn ? 0 : rules.excavator_fee;
}

/** A tool in someone's excavator, and what the player on turn pays its owner to dig with it. */
export interface PickedTool {
  readonly owner: Seat;
  /** Its place in the owner's excavator. */
  readonly tool: number;
  readonly fee: number;
}

/**
 * The tool a dig of this hex takes, which no player chooses: one of their own if
 * it can still dig the rock this turn, and otherwise that of the next player in
 * turn order who has one. An excavator has no place (Q3) and no owner can refuse
 * (Q21), so nothing else counts. Null when there is none, or no rock there.
 */
export function toolForDig(state: GameState, hex: HexId): PickedTool | null {
  const rock = state.board.cells[hex] as RockType | undefined;
  for (const owner of ownersInOrder(state)) {
    const tool = (state.players[owner] as Player).tools.findIndex((each) => each.rock === rock && !each.used);
    if (tool >= 0) return { owner, tool, fee: feeTo(state, owner) };
  }
  return null;
}

/** One player's tools as the player on turn finds them for a dig. */
export interface ToolsAtHand {
  readonly owner: Seat;
  /** What each dig with one of them costs the player on turn. */
  readonly fee: number;
  /** Whether the player on turn has the coins for that. */
  readonly canPay: boolean;
  /** Those that have not dug this turn, each with its place in the owner's excavator. */
  readonly tools: readonly { readonly place: number; readonly rock: RockType }[];
}

/**
 * Every tool that can still dig this turn, by owner, in the order `toolForDig`
 * looks through them: the first one for a rock is the one a dig of it takes. An
 * owner with none left is there too, with no tools.
 */
export function toolsAtHand(state: GameState): ToolsAtHand[] {
  const { money } = playerOnTurn(state);
  return ownersInOrder(state).map((owner) => {
    const fee = feeTo(state, owner);
    const tools = (state.players[owner] as Player).tools.flatMap(({ rock, used }, place) => (used ? [] : [{ place, rock }]));
    return { owner, fee, canPay: money >= fee, tools };
  });
}

/** GDD §6. */
function whyNoPurchase(state: GameState, { spot, discard }: Buy): Refusal | null {
  const { n_tools_max, purchases_per_turn_max } = state.rules;
  const { money, tools } = playerOnTurn(state);
  const offer = state.market[spot];
  if (offer === undefined) return 'there is no such spot on the market';
  if (offer === null) return 'the tool there was bought this turn';
  if (purchases_per_turn_max !== 'no limit' && state.turn.bought >= purchases_per_turn_max) {
    return 'no more tools can be bought this turn';
  }
  if (money < offer.price) return 'too few coins for the price';
  const full = tools.length >= n_tools_max;
  if (full && discard === null) return 'the excavator is full, so a tool has to go first';
  if (!full && discard !== null) return 'the excavator has room, so no tool has to go';
  if (discard !== null && tools[discard] === undefined) return 'there is no such tool';
  return null;
}

/**
 * Everything the player on turn may do now, in a fixed order: digs by hex, then
 * purchases by spot, then ending the turn. Nothing when the game is over.
 */
export function legalActions(state: GameState): Action[] {
  const digs = diggableHexes(state).map((hex): Dig => ({ type: 'dig', hex }));
  const places = playerOnTurn(state).tools.map((_, place) => place);
  const purchases = state.market.flatMap((_, spot) =>
    [null, ...places].map((discard): Buy => ({ type: 'buy', spot, discard })),
  );
  return [...digs, ...purchases, { type: 'endTurn' } as const].filter((action) => whyIllegal(state, action) === null);
}

export function playerOnTurn({ players, onTurn }: GameState): Player {
  return players[onTurn] as Player;
}
