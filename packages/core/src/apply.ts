import type { RockType } from '@digdug/config';

import type { Action, Buy, Dig, GameEvent } from './actions.ts';
import { cellAt, isNugget } from './board.ts';
import { neighbours } from './hex.ts';
import { type PickedTool, playerOnTurn, type Refusal, toolForDig, whyIllegal } from './legal.ts';
import { checkRock, type GameResult, type GameState, type MarketTool, type Player, richest } from './state.ts';

/** Thrown when an action is not one the player on turn may do. */
export class IllegalAction extends Error {
  readonly refusal: Refusal;

  constructor(refusal: Refusal) {
    super(refusal);
    this.name = 'IllegalAction';
    this.refusal = refusal;
  }
}

/** What an action made of a game, and all that happened on the way. */
export interface Outcome {
  readonly state: GameState;
  readonly events: readonly GameEvent[];
}

/**
 * Plays one action of the player on turn. This is the only thing that moves a
 * game on, and it leaves the state it was given as it was. `draws` are the rocks
 * of the tools that come onto the market, exactly as many as `drawsNeeded` says.
 */
export function applyAction(state: GameState, action: Action, draws: readonly RockType[] = []): Outcome {
  const refusal = whyIllegal(state, action);
  if (refusal !== null) throw new IllegalAction(refusal);
  const needed = drawsNeeded(state, action);
  if (draws.length !== needed) throw new RangeError(`this action takes ${needed} market draws, not ${draws.length}`);
  for (const rock of draws) checkRock(state.rules, rock);

  switch (action.type) {
    case 'dig':
      return dig(state, action);
    case 'buy':
      return buy(state, action, draws[0] as RockType);
    case 'endTurn':
      return endTurn(state, draws);
  }
}

/** How many tools come onto the market when this action is played. */
export function drawsNeeded(state: GameState, action: Action): number {
  switch (action.type) {
    case 'dig':
      return 0;
    case 'buy':
      return 1;
    case 'endTurn':
      return everyonePassed(state) ? 0 : state.market.filter((tool) => isWithdrawn(state, tool)).length;
  }
}

/** GDD §4 and §5. */
function dig(state: GameState, { hex }: Dig): Outcome {
  const { rules, board, onTurn: seat } = state;
  const { owner, tool, fee } = toolForDig(state, hex) as PickedTool;
  const rock = cellAt(board, hex) as RockType;
  const events: GameEvent[] = [{ type: 'dug', seat, hex, rock, owner, tool }];

  // Paid for each dig with someone else's tool (Q5).
  if (owner !== seat) events.push({ type: 'feePaid', from: seat, to: owner, coins: fee });

  // The nuggets beside the hex, and those beside each of their hexes in turn (Q6, Q22).
  const coins = rules.nugget_reward;
  const empty = state.empty.slice();
  empty[hex] = true;
  const emptied = [hex];
  for (const at of emptied) {
    for (const next of neighbours(board, at)) {
      if (empty[next] || !isNugget(board, next)) continue;
      empty[next] = true;
      emptied.push(next);
      events.push({ type: 'nuggetCollected', seat, hex: next, coins });
    }
  }
  const collected = emptied.length - 1;

  const players = state.players.map((player, i): Player => ({
    money: player.money + (i === seat ? collected * coins - fee : 0) + (i === owner ? fee : 0),
    tools: i === owner ? replaceAt(player.tools, tool, { rock, used: true }) : player.tools,
  }));
  const nuggetsLeft = state.nuggetsLeft - collected;
  const turn = { ...state.turn, cleared: [...state.turn.cleared, ...emptied] };
  const next = { ...state, empty, players, nuggetsLeft, turn };
  // The last nugget ends the game at once, in the middle of the turn (Q40).
  return nuggetsLeft === 0 ? end(next, 'last nugget', events) : { state: next, events };
}

/** GDD §6. */
function buy(state: GameState, { spot, discard }: Buy, arriving: RockType): Outcome {
  const { rules, onTurn: seat } = state;
  const { money, tools } = playerOnTurn(state);
  const { rock, price } = state.market[spot] as MarketTool;
  const events: GameEvent[] = [];

  // The new tool takes the place of the one got rid of, so no other tool moves.
  const place = discard ?? tools.length;
  const gone = tools[place];
  if (gone !== undefined) events.push({ type: 'toolDiscarded', seat, tool: place, rock: gone.rock });
  events.push({ type: 'toolBought', seat, spot, rock, price, tool: place });
  const player: Player = { money: money - price, tools: replaceAt(tools, place, { rock, used: false }) };

  const offer: MarketTool = { rock: arriving, price: rules.market_starting_price, arrivedThisTurn: true };
  events.push({ type: 'toolArrived', spot, rock: offer.rock, price: offer.price });

  return {
    state: {
      ...state,
      players: replaceAt(state.players, seat, player),
      market: replaceAt(state.market, spot, offer),
      turn: { ...state.turn, bought: state.turn.bought + 1 },
    },
    events,
  };
}

/** GDD §6 and §7. */
function endTurn(state: GameState, draws: readonly RockType[]): Outcome {
  const { rules, onTurn: seat } = state;
  const passed = isPass(state);
  const passesInARow = passed ? state.passesInARow + 1 : 0;
  const events: GameEvent[] = [{ type: 'turnEnded', seat, passed }];
  if (everyonePassed(state)) return end({ ...state, passesInARow }, 'everyone passed', events);

  const arriving = draws.values();
  const market = state.market.map((offer, spot): MarketTool => {
    if (offer.arrivedThisTurn) return { ...offer, arrivedThisTurn: false };
    if (!isWithdrawn(state, offer)) {
      const price = offer.price - rules.market_price_drop;
      events.push({ type: 'priceDropped', spot, rock: offer.rock, price });
      return { ...offer, price };
    }
    const rock = arriving.next().value as RockType;
    const price = rules.market_starting_price;
    events.push({ type: 'toolWithdrawn', spot, rock: offer.rock }, { type: 'toolArrived', spot, rock, price });
    return { rock, price, arrivedThisTurn: false };
  });

  // Every tool can be used again, those that someone else used included (Q20).
  const players = state.players.map(({ money, tools }): Player => ({
    money,
    tools: tools.map(({ rock }) => ({ rock, used: false })),
  }));
  const onTurn = (seat + 1) % players.length;
  const turn = { number: state.turn.number + 1, cleared: [], bought: 0 };
  events.push({ type: 'turnStarted', seat: onTurn, turn: turn.number });
  return { state: { ...state, players, market, onTurn, turn, passesInARow }, events };
}

/** Whether ending the turn now would make it a pass: the player did nothing at all (Q37). */
function isPass({ turn }: GameState): boolean {
  return turn.cleared.length === 0 && turn.bought === 0;
}

/** Whether ending the turn now would end the game: every player in a row has passed (Q12). */
function everyonePassed(state: GameState): boolean {
  return isPass(state) && state.passesInARow + 1 >= state.players.length;
}

/** Whether a market tool is replaced when the turn ends, rather than dropping in price or staying as it is. */
function isWithdrawn({ rules }: GameState, { price, arrivedThisTurn }: MarketTool): boolean {
  return !arrivedThisTurn && price - rules.market_price_drop <= rules.market_replacement_price;
}

/** The most money wins, a tie shared (GDD §7). */
function end(state: GameState, reason: GameResult['reason'], events: readonly GameEvent[]): Outcome {
  const result: GameResult = { reason, winners: richest(state.players) };
  return { state: { ...state, result }, events: [...events, { type: 'gameEnded', ...result }] };
}

/** A copy of a list with one item replaced, or added at its end. */
function replaceAt<T>(list: readonly T[], at: number, item: T): T[] {
  const copy = list.slice();
  copy[at] = item;
  return copy;
}
