import type { RockType } from '@digdug/config';

import type { Action } from './actions.ts';
import { passEndsTheGame } from './passing.ts';
import { createRng, type Rng, type Seed } from './rng.ts';
import type { GameState, MarketTool, Rules } from './state.ts';

/** The random numbers that a game played from a seed draws its market with. */
export function marketStream(seed: Seed): Rng {
  return createRng(seed).fork('market');
}

/** The rocks of the tools a game starts with on its market, one for each spot. */
export function firstMarket(rng: Rng, rules: Rules): RockType[] {
  return drawTools(rng, rules, rules.market_size, []);
}

/** The rocks of the tools that come onto the market when this action is played, drawn for `applyAction`. */
export function marketDraws(rng: Rng, state: GameState, action: Action): RockType[] {
  return drawTools(rng, state.rules, drawsNeeded(state, action), stayingRocks(state));
}

/**
 * How many tools come onto the market when this action is played. They all come
 * as a turn ends, so nothing in a turn tells the player what comes next, and it
 * can be started over (Q51).
 */
export function drawsNeeded(state: GameState, action: Action): number {
  if (action.type !== 'endTurn' || passEndsTheGame(state)) return 0;
  return state.market.length - stayingRocks(state).length;
}

/**
 * The rocks of the tools that are still on the market once this turn has ended:
 * all but those bought in it and those whose price then reaches 0.
 */
export function stayingRocks(state: GameState): RockType[] {
  return state.market.flatMap((offer) => (offer === null || isWithdrawn(state, offer) ? [] : [offer.rock]));
}

/** Whether a market tool is replaced when the turn ends, rather than dropping in price. */
export function isWithdrawn({ rules }: GameState, { price }: MarketTool): boolean {
  return price - rules.market_price_drop <= rules.market_replacement_price;
}

/**
 * The rocks of `count` tools, drawn one after another, each by its weight (GDD
 * §6, Q39): of all the rocks there are, or only of those that no other tool on
 * the market is for (Q62). `staying` are the rocks of the tools already there.
 */
function drawTools(rng: Rng, rules: Rules, count: number, staying: readonly RockType[]): RockType[] {
  const drawn: RockType[] = [];
  for (let i = 0; i < count; i++) {
    const rocks = rules.market_rocks_differ
      ? rules.rock_types.filter((rock) => !staying.includes(rock) && !drawn.includes(rock))
      : rules.rock_types;
    drawn.push(rng.weightedPick(rocks, rocks.map((rock) => rules.market_draw_weights[rock])));
  }
  return drawn;
}
