import { NUGGET } from './board.ts';
import type { Action, Buy, Dig } from './actions.ts';
import { diggableHexes, isExposed, isInPlace } from './exposure.ts';
import type { GameState, Player, Seat } from './state.ts';

/** Why the rules refuse an action. */
export type Refusal =
  | 'the game is over'
  | 'there is no such hex'
  | 'the hex is already empty'
  | 'no tool digs a nugget'
  | 'the hex is not exposed'
  | 'the hex does not touch what was cleared this turn'
  | 'there is no such tool'
  | 'the tool is for another rock'
  | 'the tool was already used this turn'
  | 'too few coins for the fee'
  | 'there is no such spot on the market'
  | 'no more tools can be bought this turn'
  | 'too few coins for the price'
  | 'the excavator is full, so a tool has to go first'
  | 'the excavator has room, so no tool has to go';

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

/** GDD §3 to §5. Any seat's tool may be named: an excavator has no place (Q3), and no owner can refuse (Q21). */
function whyNoDig(state: GameState, { hex, owner, tool: place }: Dig): Refusal | null {
  const cell = state.board.cells[hex];
  if (cell === undefined) return 'there is no such hex';
  if (state.empty[hex]) return 'the hex is already empty';
  if (cell === NUGGET) return 'no tool digs a nugget';
  if (!isExposed(state, hex)) return 'the hex is not exposed';
  if (!isInPlace(state, hex)) return 'the hex does not touch what was cleared this turn';
  const tool = state.players[owner]?.tools[place];
  if (tool === undefined) return 'there is no such tool';
  if (tool.rock !== cell) return 'the tool is for another rock';
  if (tool.used) return 'the tool was already used this turn';
  if (owner !== state.onTurn && playerOnTurn(state).money < state.rules.excavator_fee) return 'too few coins for the fee';
  return null;
}

/** GDD §6. */
function whyNoPurchase(state: GameState, { spot, discard }: Buy): Refusal | null {
  const { n_tools_max, purchases_per_turn_max } = state.rules;
  const { money, tools } = playerOnTurn(state);
  const offer = state.market[spot];
  if (offer === undefined) return 'there is no such spot on the market';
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
 * Everything the player on turn may do now, in a fixed order: digs by hex, each
 * with the player's own tools first and then the others' in turn order; then
 * purchases by spot; then ending the turn. Nothing when the game is over.
 */
export function legalActions(state: GameState): Action[] {
  const { board, market, players, onTurn } = state;
  const seats = players.map((_, i): Seat => (onTurn + i) % players.length);
  const digs = diggableHexes(state).flatMap((hex) =>
    seats.flatMap((owner) =>
      (players[owner] as Player).tools.flatMap(({ rock }, tool): Dig[] =>
        rock === board.cells[hex] ? [{ type: 'dig', hex, owner, tool }] : [],
      ),
    ),
  );
  const places = playerOnTurn(state).tools.map((_, place) => place);
  const purchases = market.flatMap((_, spot) =>
    [null, ...places].map((discard): Buy => ({ type: 'buy', spot, discard })),
  );
  return [...digs, ...purchases, { type: 'endTurn' } as const].filter((action) => whyIllegal(state, action) === null);
}

export function playerOnTurn({ players, onTurn }: GameState): Player {
  return players[onTurn] as Player;
}
