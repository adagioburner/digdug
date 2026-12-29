import { GDD_RULES, ROCK_TYPES, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import type { Action } from './actions.ts';
import { applyAction } from './apply.ts';
import { boardFromText } from './board.ts';
import { legalActions, whyIllegal } from './legal.ts';
import { drawsNeeded, firstMarket, marketDraws, marketStream } from './market.ts';
import { createRng } from './rng.ts';
import { createGame, type GameState, type Rules } from './state.ts';
import { at, buy, digs, END_TURN, gameOn, marketOf, moneyOf, play, pricesOf, RULES, toolsOf } from './testing.ts';

/** GDD §6, statement by statement. */

const BOARD = `
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
sa    sa    Au
   sa    sa
`;

/** The same, with other rocks further down. */
const LAYERS = `
sa    sa    sa
   sa    sa
sa    sa    sa
   sa    sa
cl    cl    cl
   cl    cl
sl    sl    Au
   sl    sl
`;

const MARKET: [RockType, number][] = [['sand', 7], ['clay', 3], ['ice', 10], ['slate', 1], ['basalt', 5]];

/** Digs with a tool of the player's own, so that a turn is not a pass. */
const digSomething: Action = { type: 'dig', hex: 0 };

describe(GDD_RULES.marketSize, () => {
  const forSale = ({ market }: GameState): number => market.filter((offer) => offer !== null).length;

  it('has market_size tools at the start of every turn, whatever was bought or replaced in the one before', () => {
    const state = gameOn(BOARD, { market: MARKET });
    expect(forSale(state)).toBe(RULES.market_size);
    expect(forSale(play(state, buy(1), buy(4), END_TURN).state)).toBe(RULES.market_size);
    expect(forSale(play(state, END_TURN).state)).toBe(RULES.market_size);
  });

  it('has one fewer for each tool bought in the turn being played', () => {
    expect(forSale(play(gameOn(BOARD, { market: MARKET }), buy(1), buy(4)).state)).toBe(RULES.market_size - 2);
  });
});

describe(GDD_RULES.priceStartsAndDrops, () => {
  it('drops from 10 to 1 over nine turns', () => {
    let state = gameOn(BOARD, { tools: [[], [], [], [], []] });
    const prices = [marketOf(state)[0]?.[1]];
    for (let turn = 1; turn <= 9; turn++) {
      // Each player buys elsewhere on the market, so that the game goes on.
      state = play(state, buy(4), END_TURN).state;
      prices.push(marketOf(state)[0]?.[1]);
    }
    expect(prices).toEqual([10, 9, 8, 7, 6, 5, 4, 3, 2, 1]);
  });

  it('says what each new price is', () => {
    const { events } = play(gameOn(BOARD, { market: MARKET }), digSomething, END_TURN);
    expect(events.filter(({ type }) => type === 'priceDropped')).toEqual([
      { type: 'priceDropped', spot: 0, rock: 'sand', price: 6 },
      { type: 'priceDropped', spot: 1, rock: 'clay', price: 2 },
      { type: 'priceDropped', spot: 2, rock: 'ice', price: 9 },
      { type: 'priceDropped', spot: 4, rock: 'basalt', price: 4 },
    ]);
  });
});

describe(GDD_RULES.replacedAtZero, () => {
  it('puts the drawn tool in its spot, at 10, and touches no other', () => {
    const state = gameOn(BOARD, { market: MARKET });
    expect(drawsNeeded(state, END_TURN)).toBe(1);
    const { state: after, events } = applyAction(state, END_TURN, ['granite']);
    expect(marketOf(after)).toEqual([['sand', 6], ['clay', 2], ['ice', 9], ['granite', 10], ['basalt', 4]]);
    expect(events).toContainEqual({ type: 'toolWithdrawn', spot: 3, rock: 'slate' });
    expect(events).toContainEqual({ type: 'toolArrived', spot: 3, rock: 'granite', price: 10 });
  });

  it('takes one draw for each tool that reaches 0, spot by spot', () => {
    const state = gameOn(BOARD, { market: MARKET.map(([rock]) => [rock, 1]) });
    expect(drawsNeeded(state, END_TURN)).toBe(5);
    const draws: RockType[] = ['basalt', 'granite', 'slate', 'limestone', 'ice'];
    expect(marketOf(applyAction(state, END_TURN, draws).state)).toEqual(draws.map((rock) => [rock, 10]));
  });

  it('refuses too few draws, too many, and a rock the game does not have', () => {
    const state = gameOn(BOARD, { market: MARKET });
    expect(() => applyAction(state, END_TURN)).toThrow('this action takes 1 market draws, not 0');
    expect(() => applyAction(state, END_TURN, ['ice', 'ice'])).toThrow('this action takes 1 market draws, not 2');
    expect(() => applyAction(state, digSomething, ['ice'])).toThrow('this action takes 0 market draws, not 1');
    expect(() => applyAction(state, END_TURN, ['sandstone' as RockType])).toThrow('no rock called “sandstone”');
  });
});

describe(GDD_RULES.neverSoldAtZero, () => {
  it('sells a tool for 1 at its lowest, and has replaced it by the next turn', () => {
    const state = gameOn(BOARD, { market: MARKET });
    expect(moneyOf(play(state, buy(3)).state)).toEqual([49, 50]);
    const next = play(state, digSomething, END_TURN).state;
    expect(Math.min(...pricesOf(next).map(Number))).toBeGreaterThan(0);
  });
});

describe(GDD_RULES.purchase, () => {
  it('takes the price and gives the tool, and another takes its spot at 10', () => {
    const state = gameOn(BOARD, { market: MARKET });
    const { state: after, events } = applyAction(state, buy(1));
    expect(moneyOf(after)).toEqual([47, 50]);
    expect(toolsOf(after, 0)).toEqual(['sand', 'clay', 'clay']);
    expect(events).toEqual([{ type: 'toolBought', seat: 0, spot: 1, rock: 'clay', price: 3, tool: 2 }]);

    const { state: next, events: ending } = applyAction(after, END_TURN, ['limestone', 'granite']);
    expect(marketOf(next)).toEqual([['sand', 6], ['limestone', 10], ['ice', 9], ['granite', 10], ['basalt', 4]]);
    expect(ending).toContainEqual({ type: 'toolArrived', spot: 1, rock: 'limestone', price: 10 });
  });

  it('is only for the player on turn', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), END_TURN, buy(1));
    expect(moneyOf(state)).toEqual([50, 48]);
    expect(toolsOf(state, 1)).toEqual(['sand', 'clay', 'clay']);
  });

  it('needs a spot that is there', () => {
    const state = gameOn(BOARD);
    for (const spot of [-1, 5, 0.5]) expect(whyIllegal(state, buy(spot))).toBe('there is no such spot on the market');
  });
});

describe(GDD_RULES.newcomerShownNextTurn, () => {
  it('draws nothing and shows nothing while the turn goes on', () => {
    const state = gameOn(BOARD, { market: MARKET });
    expect(drawsNeeded(state, buy(1))).toBe(0);
    const { state: after, events } = play(state, buy(1), digSomething);
    expect(marketOf(after)).toEqual([['sand', 7], null, ['ice', 10], ['slate', 1], ['basalt', 5]]);
    expect(events.map(({ type }) => type)).not.toContain('toolArrived');
  });

  it('shows it to the next player', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(1), END_TURN);
    expect(state.onTurn).toBe(1);
    expect(marketOf(state)[1]).toEqual(['granite', 10]);
  });
});

describe(GDD_RULES.emptyUntilThen, () => {
  it('sells nothing from the spot of a tool bought this turn', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(1));
    expect(whyIllegal(state, buy(1))).toBe('the tool there was bought this turn');
    expect(legalActions(state).some((action) => action.type === 'buy' && action.spot === 1)).toBe(false);
  });

  it('leaves nothing to buy after market_size purchases', () => {
    const { state } = play(gameOn(BOARD, { tools: [[], []] }), ...[0, 1, 2, 3, 4].map((spot) => buy(spot)));
    expect(state.turn.bought).toBe(RULES.market_size);
    expect(legalActions(state).map(({ type }) => type)).not.toContain('buy');
  });
});

describe(GDD_RULES.purchaseNeedsTheCoins, () => {
  it('refuses a price above what the player has, and takes their last coins', () => {
    const state = gameOn(BOARD, { market: MARKET, money: [5, 50] });
    expect(whyIllegal(state, buy(0))).toBe('too few coins for the price');
    expect(moneyOf(play(state, buy(4)).state)).toEqual([0, 50]);
  });
});

describe(GDD_RULES.fullExcavator, () => {
  const full = (): GameState =>
    gameOn(BOARD, { tools: [['sand', 'clay', 'ice', 'slate', 'basalt'], ['sand']], market: MARKET });

  it('needs the name of a tool to get rid of, and puts the new one in its place', () => {
    const state = full();
    expect(whyIllegal(state, buy(1))).toBe('the excavator is full, so a tool has to go first');
    const { state: after, events } = play(state, buy(1, 2));
    expect(toolsOf(after, 0)).toEqual(['sand', 'clay', 'clay', 'slate', 'basalt']);
    expect(events.slice(0, 2)).toEqual([
      { type: 'toolDiscarded', seat: 0, tool: 2, rock: 'ice' },
      { type: 'toolBought', seat: 0, spot: 1, rock: 'clay', price: 3, tool: 2 },
    ]);
  });

  it('needs the name of one that is there', () => {
    expect(whyIllegal(full(), buy(1, 5))).toBe('there is no such tool');
    expect(whyIllegal(full(), buy(1, -1))).toBe('there is no such tool');
  });
});

describe(GDD_RULES.toolGoesOnlyThen, () => {
  it('refuses to get rid of a tool while there is room', () => {
    expect(whyIllegal(gameOn(BOARD, { market: MARKET }), buy(1, 0))).toBe('the excavator has room, so no tool has to go');
  });

  it('leaves the choice of the tool to the player', () => {
    const state = gameOn(BOARD, { tools: [['sand', 'clay', 'ice', 'slate', 'basalt'], []] });
    const choices = legalActions(state).flatMap((action) => (action.type === 'buy' && action.spot === 0 ? [action.discard] : []));
    expect(choices).toEqual([0, 1, 2, 3, 4]);
  });
});

describe(GDD_RULES.pricesDropAfterEveryTurn, () => {
  it('drops them after each player’s turn, not once a round', () => {
    const state = gameOn(BOARD, { tools: [['sand'], ['sand'], ['sand']] });
    const prices = [1, 2, 3].map((turns) => {
      let after = state;
      for (let i = 0; i < turns; i++) after = play(after, digs(1, i + 1), END_TURN).state;
      return marketOf(after)[0]?.[1];
    });
    expect(prices).toEqual([9, 8, 7]);
  });
});

describe(GDD_RULES.pricesDropAfterAPass, () => {
  it('drops them when the player did nothing', () => {
    const { state } = play(gameOn(BOARD), END_TURN);
    expect(state.passesInARow).toBe(1);
    expect(pricesOf(state)).toEqual([9, 9, 9, 9, 9]);
  });
});

describe(GDD_RULES.anyNumberUsableAtOnce, () => {
  it('sells one tool after another in one turn, as long as there are coins', () => {
    const state = gameOn(BOARD, { tools: [[], []] });
    const after = play(state, buy(0), buy(1), buy(2), buy(3), buy(4)).state;
    expect(toolsOf(after, 0)).toHaveLength(5);
    expect(after.turn.bought).toBe(5);
    expect(moneyOf(after)).toEqual([0, 50]);
  });

  it('digs with a tool in the turn it was bought', () => {
    const state = gameOn(BOARD, { tools: [[], []], market: MARKET });
    const after = play(state, buy(0), digs(1, 1)).state;
    expect(after.empty[at(after, 1, 1)]).toBe(true);
    expect(after.players[0]?.tools).toEqual([{ rock: 'sand', used: true }]);
  });

  it('has room for a cap, if there ever is one', () => {
    const state = gameOn(BOARD, { rules: { purchases_per_turn_max: 1 } });
    const { state: after } = play(state, buy(0));
    expect(whyIllegal(after, buy(1))).toBe('no more tools can be bought this turn');
    expect(whyIllegal(play(after, END_TURN).state, buy(1))).toBeNull();
  });
});

describe(GDD_RULES.anyOrder, () => {
  it('lets a player dig, buy, dig again and buy again', () => {
    const state = gameOn(LAYERS, { tools: [['sand'], []], market: MARKET });
    const after = play(state, digs(1, 1), buy(0), digs(1, 2), buy(1), digs(1, 3)).state;
    expect(after.turn).toMatchObject({ number: 1, bought: 2 });
    expect(after.turn.cleared).toHaveLength(3);
  });
});

describe(GDD_RULES.replacedToolUsableAgain, () => {
  it('digs with the tool bought in place of one already used', () => {
    const state = gameOn(LAYERS, { tools: [['sand', 'ice', 'ice', 'ice', 'ice'], []], market: MARKET });
    const after = play(state, digs(1, 1), buy(0, 0), digs(1, 2), buy(1, 0), digs(1, 3), buy(3, 0), digs(1, 4)).state;
    expect(after.turn.cleared).toHaveLength(4);
    expect(toolsOf(after, 0)).toEqual(['slate', 'ice', 'ice', 'ice', 'ice']);
  });
});

describe(GDD_RULES.discardIsForNothing, () => {
  it('pays nothing back, and the tool is nowhere any more', () => {
    const state = gameOn(BOARD, { tools: [['granite', 'clay', 'clay', 'clay', 'clay'], ['clay']], market: MARKET });
    const after = play(state, buy(3, 0)).state;
    expect(moneyOf(after)).toEqual([49, 50]);
    expect([...toolsOf(after, 0), ...toolsOf(after, 1), ...marketOf(after).map((offer) => offer?.[0])]).not.toContain('granite');
  });
});

describe(GDD_RULES.marketNeverHasTwoAlike, () => {
  const TWICE = 'the market never has two tools for the same rock, and this has two for ice';
  const start = (rules: Rules, market: readonly RockType[]): GameState =>
    createGame({ rules, board: boardFromText(BOARD), tools: [['sand', 'clay'], ['sand', 'clay']], market });

  it('refuses a first market with two for one rock', () => {
    expect(() => start(RULES, ['ice', 'sand', 'ice', 'slate', 'basalt'])).toThrow(TWICE);
  });

  it('refuses a tool for a rock that another on the market is for, and two for one rock at once', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(0));
    // Sand was bought and slate reaches 0. Clay, ice and basalt stay.
    expect(() => applyAction(state, END_TURN, ['ice', 'granite'])).toThrow(TWICE);
    expect(() => applyAction(gameOn(BOARD, { market: [['ice', 1], ...MARKET.slice(1)] }), END_TURN, ['ice', 'ice'])).toThrow(TWICE);
    expect(marketOf(applyAction(state, END_TURN, ['granite', 'limestone']).state).map((offer) => offer?.[0]))
      .toEqual(['granite', 'clay', 'ice', 'limestone', 'basalt']);
  });

  it('draws it so, for a first market and for what comes onto it later', () => {
    const rng = createRng('never two alike');
    for (let i = 0; i < 500; i++) expect(new Set(firstMarket(rng, RULES)).size).toBe(RULES.market_size);
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(0));
    for (let i = 0; i < 500; i++) {
      const draws = marketDraws(rng, state, END_TURN);
      expect(new Set(['clay', 'ice', 'basalt', ...draws]).size).toBe(RULES.market_size);
    }
  });

  it('is not a rule of a game kept from before there was one, which plays on as it began', () => {
    const { market_rocks_differ: _, ...before } = RULES;
    const rules = before as Rules;
    const state = start(rules, ['ice', 'ice', 'ice', 'sand', 'sand']);
    expect(marketOf(state).map((offer) => offer?.[0])).toEqual(['ice', 'ice', 'ice', 'sand', 'sand']);
    const { state: bought } = play(state, buy(4));
    expect(marketOf(applyAction(bought, END_TURN, ['ice']).state)[4]).toEqual(['ice', 10]);
    const drawn = Array.from({ length: 100 }, (_each, i) => firstMarket(createRng(`market ${i}`), rules));
    expect(drawn.some((rocks) => new Set(rocks).size < rocks.length)).toBe(true);
  });
});

describe(GDD_RULES.allStartAtTen, () => {
  it('prices the first five alike', () => {
    expect(pricesOf(gameOn(BOARD))).toEqual([10, 10, 10, 10, 10]);
  });
});

describe(GDD_RULES.replacementMayBeTheSame, () => {
  it('takes a draw for the rock just sold', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(1));
    expect(marketOf(applyAction(state, END_TURN, ['clay', 'granite']).state)[1]).toEqual(['clay', 10]);
  });
});

describe(GDD_RULES.newcomerKeepsItsPrice, () => {
  it('shows the next player a tool that came in place of a bought one at 10, and drops it from then on', () => {
    const { state: bought } = play(gameOn(BOARD, { market: MARKET }), buy(1));
    const next = applyAction(bought, END_TURN, ['granite', 'limestone']).state;
    expect(marketOf(next)).toEqual([['sand', 6], ['granite', 10], ['ice', 9], ['limestone', 10], ['basalt', 4]]);
    expect(marketOf(play(next, END_TURN).state)[1]).toEqual(['granite', 9]);
  });

  it('does the same for a tool that came in place of one that reached 0, from the turn after', () => {
    // It arrives as the turn ends, so the next player sees it at 10, and the one after at 9.
    const { state } = applyAction(gameOn(BOARD, { market: MARKET }), END_TURN, ['granite']);
    expect(marketOf(state)[3]).toEqual(['granite', 10]);
    expect(marketOf(play(state, buy(0), END_TURN).state)[3]).toEqual(['granite', 9]);
  });

  it('takes one draw for each spot, bought from or fallen to 0', () => {
    const { state } = play(gameOn(BOARD, { market: MARKET }), buy(0), buy(3));
    // Slate would have reached 0, but it was bought: its spot takes one draw, not two.
    expect(drawsNeeded(state, END_TURN)).toBe(2);
  });
});

describe(GDD_RULES.everyRockEquallyLikely, () => {
  /** How often each rock is among some that were drawn. */
  const shareOf = (rock: RockType, drawn: readonly RockType[]): number => drawn.filter((other) => other === rock).length / drawn.length;

  it('has each of the seven about as often in every spot of a first market', () => {
    const rng = createRng('draws');
    const markets = Array.from({ length: 20_000 }, () => firstMarket(rng, RULES));
    for (let spot = 0; spot < RULES.market_size; spot++) {
      const drawn = markets.map((market) => market[spot] as RockType);
      for (const rock of ROCK_TYPES) expect(Math.abs(shareOf(rock, drawn) - 1 / 7), `${rock} in spot ${spot}`).toBeLessThan(0.015);
    }
  });

  it('has each rock that may come onto it later about as often', () => {
    // Slate reaches 0. Sand, clay, ice and basalt stay, so one of the other three comes, slate again included.
    const rng = createRng('draws');
    const state = gameOn(BOARD, { market: MARKET });
    const drawn = Array.from({ length: 9_000 }, () => marketDraws(rng, state, END_TURN)[0] as RockType);
    expect(new Set(drawn)).toEqual(new Set(['limestone', 'slate', 'granite']));
    for (const rock of ['limestone', 'slate', 'granite'] as const) expect(Math.abs(shareOf(rock, drawn) - 1 / 3), rock).toBeLessThan(0.02);
  });

  it('goes by the config’s weights, so that another answer drops in', () => {
    const weights = { sand: 0, clay: 0, ice: 3, limestone: 0, slate: 0, granite: 0, basalt: 1 };
    const rng = createRng('draws');
    const drawn = Array.from({ length: 4000 }, () => firstMarket(rng, { ...RULES, market_size: 1, market_draw_weights: weights })).flat();
    expect(new Set(drawn)).toEqual(new Set(['ice', 'basalt']));
    expect(shareOf('ice', drawn)).toBeCloseTo(0.75, 1);
  });

  it('gives a seeded game a stream of its own', () => {
    const markets = (rng: ReturnType<typeof createRng>): RockType[][] => Array.from({ length: 4 }, () => firstMarket(rng, RULES));
    expect(markets(marketStream('digdug'))).toEqual(markets(marketStream('digdug')));
    expect(markets(marketStream('digdug'))).not.toEqual(markets(createRng('digdug')));
  });
});
