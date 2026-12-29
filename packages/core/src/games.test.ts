import { type LowerColumns, ROCK_TYPES, type RockType } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import type { Action, GameEvent } from './actions.ts';
import { applyAction, IllegalAction, type Outcome } from './apply.ts';
import { type Board, type Cell, NUGGET, nuggets } from './board.ts';
import { hexCount, type HexId, neighbours, rowOf } from './hex.ts';
import { legalActions, whyIllegal } from './legal.ts';
import { firstMarket, marketDraws } from './market.ts';
import { endedTurns, replay, type Step } from './replay.ts';
import { createRng, type Rng } from './rng.ts';
import { createGame, type GameSetup, type GameState, type Player } from './state.ts';
import { moneyOf, nuggetsStillThere, RULES } from './testing.ts';

/**
 * Whole games of random legal play, on random boards of every shape, and what
 * must hold in all of them. The boards are not the generator's: here nuggets may
 * lie anywhere and touch, so that chains come up too.
 */

interface PlayedGame {
  readonly setup: GameSetup;
  readonly steps: readonly Step[];
  readonly states: readonly GameState[];
  readonly events: readonly GameEvent[];
}

function randomBoard(rng: Rng): Board {
  const width = rng.nextIntInclusive(2, 9);
  const height = rng.nextIntInclusive(2, 14);
  const lowerColumns: LowerColumns = rng.pick(['even', 'odd']);
  // Nuggets lie from some row down, sparse or thick with chains: short games and long ones.
  const first = width * rng.nextInt(height);
  const share = 0.4 * rng.nextFloat() ** 2;
  const cells = Array.from({ length: width * height }, (_, hex): Cell =>
    hex >= first && rng.nextFloat() < share ? NUGGET : rng.pick(ROCK_TYPES),
  );
  cells[rng.nextIntInclusive(first, cells.length - 1)] = NUGGET;
  return { width, height, lowerColumns, cells };
}

function playAtRandom(seed: string): PlayedGame {
  const rng = createRng(seed);
  const tools = Array.from({ length: rng.nextIntInclusive(2, 6) }, (): RockType[] => [
    rng.pick(ROCK_TYPES),
    rng.pick(ROCK_TYPES),
  ]);
  const setup: GameSetup = { rules: RULES, board: randomBoard(rng), tools, market: firstMarket(rng, RULES) };
  // How often the players of this game leave the market alone, and how often they do
  // something while they can: between them, games are short and long, rich and poor.
  const thrift = rng.nextFloat();
  const zeal = rng.nextFloat();
  const states = [createGame(setup)];
  const steps: Step[] = [];
  const events: GameEvent[] = [];
  for (;;) {
    const state = states.at(-1) as GameState;
    if (state.result !== null) return { setup, steps, states, events };
    let actions = legalActions(state);
    if (rng.nextFloat() < thrift) actions = actions.filter(({ type }) => type !== 'buy');
    if (rng.nextFloat() < zeal && actions.length > 1) actions = actions.filter(({ type }) => type !== 'endTurn');
    const action = rng.pick(actions);
    const draws = marketDraws(rng, state, action);
    const outcome = applyAction(state, action, draws);
    steps.push({ action, draws });
    states.push(outcome.state);
    events.push(...outcome.events);
  }
}

const GAMES = Array.from({ length: 200 }, (_, i) => playAtRandom(`random game ${i + 1}`));

/** Every hex that empty hexes join to the surface, by walking there from the top of each column. */
function reachableFromTheSurface({ board, empty }: GameState): Set<HexId> {
  const reached = new Set<HexId>();
  const open = Array.from({ length: board.width }, (_, hex) => hex);
  for (const hex of open) {
    if (reached.has(hex)) continue;
    reached.add(hex);
    if (empty[hex]) open.push(...neighbours(board, hex));
  }
  return reached;
}

/** Whether some hexes hang together, each touching another of them. */
function isOnePlace(board: Board, hexes: readonly HexId[]): boolean {
  const left = new Set(hexes.slice(1));
  const open = hexes.slice(0, 1);
  for (const hex of open) {
    for (const next of neighbours(board, hex)) if (left.delete(next)) open.push(next);
  }
  return left.size === 0;
}

const reasons = (game: PlayedGame): string | undefined => game.states.at(-1)?.result?.reason;

describe('any game', () => {
  it('ends, one way or the other, within the turns its hexes and coins allow', () => {
    for (const game of GAMES) {
      const { board, tools } = game.setup;
      const { turn, result } = game.states.at(-1) as GameState;
      expect(result).not.toBeNull();
      // Each turn that is not a pass digs a hex or spends a coin, and passes in a row end the game.
      const coins = tools.length * RULES.starting_money + nuggets(board).length * RULES.nugget_reward;
      expect(turn.number).toBeLessThanOrEqual((hexCount(board) + coins + 1) * tools.length);
    }
    // Both ways come up, so both are covered by all that follows.
    expect(new Set(GAMES.map(reasons))).toEqual(new Set(['last nugget', 'everyone passed']));
  });

  it('neither makes nor loses a coin, but for nuggets and the market', () => {
    for (const { setup, states, events } of GAMES) {
      const started = setup.tools.length * RULES.starting_money;
      const collected = events.filter(({ type }) => type === 'nuggetCollected').length * RULES.nugget_reward;
      const spent = events.reduce((sum, event) => sum + (event.type === 'toolBought' ? event.price : 0), 0);
      const held = moneyOf(states.at(-1) as GameState).reduce((sum, money) => sum + money, 0);
      expect(held).toBe(started + collected - spent);
    }
  });

  it('keeps every state within the rules', () => {
    for (const { states } of GAMES) {
      for (const state of states) {
        const { board, empty, players, market, turn } = state;
        for (const { money, tools } of players) {
          expect(money).toBeGreaterThanOrEqual(0);
          expect(tools.length).toBeLessThanOrEqual(RULES.n_tools_max);
        }
        expect(market).toHaveLength(RULES.market_size);
        const offered = market.flatMap((offer) => (offer === null ? [] : [offer.rock]));
        expect(new Set(offered).size).toBe(offered.length);
        for (const offer of market) {
          if (offer === null) continue;
          expect(offer.price).toBeGreaterThan(RULES.market_replacement_price);
          expect(offer.price).toBeLessThanOrEqual(RULES.market_starting_price);
        }
        // A spot is empty only for a tool bought this turn (Q51).
        expect(market.filter((offer) => offer === null)).toHaveLength(turn.bought);
        expect(state.nuggetsLeft).toBe(nuggetsStillThere(state));
        expect(isOnePlace(board, turn.cleared)).toBe(true);
        const emptied = empty.flatMap((is, hex) => (is ? [hex] : []));
        const reached = reachableFromTheSurface(state);
        expect(emptied.every((hex) => reached.has(hex))).toBe(true);
        // A nugget beside a hex that was cleared has been collected.
        expect(emptied.flatMap((hex) => neighbours(board, hex)).some((hex) => board.cells[hex] === NUGGET && !empty[hex])).toBe(false);
      }
    }
  });

  it('digs exactly the rock that is reachable from the surface, in one place, with a tool for it', () => {
    for (const { states } of GAMES.slice(0, 60)) {
      for (const state of states) {
        if (state.result !== null) continue;
        const reached = reachableFromTheSurface(state);
        const offered = new Set(legalActions(state).flatMap((action) => (action.type === 'dig' ? [action.hex] : [])));
        const { money } = state.players[state.onTurn] as Player;
        for (let hex = 0; hex < hexCount(state.board); hex++) {
          const diggable =
            reached.has(hex) &&
            !state.empty[hex] &&
            isOnePlace(state.board, [hex, ...state.turn.cleared]) &&
            state.players.some(({ tools }, seat) =>
              tools.some(({ rock, used }) => rock === state.board.cells[hex] && !used && (seat === state.onTurn || money > 0)),
            );
          expect(offered.has(hex)).toBe(diggable);
        }
      }
    }
  });

  it('digs with the tool of whoever comes first, counted from the player on turn', () => {
    for (const { states, steps } of GAMES.slice(0, 60)) {
      steps.forEach(({ action }, i) => {
        if (action.type !== 'dig') return;
        const [before, after] = states.slice(i, i + 2) as [GameState, GameState];
        const { players, onTurn } = before;
        const used = (state: GameState): number[] => state.players.map(({ tools }) => tools.filter((tool) => tool.used).length);
        const owner = used(after).findIndex((count, seat) => count > (used(before)[seat] as number));
        const have = [...players.keys()].filter((seat) =>
          (players[seat] as Player).tools.some((tool) => tool.rock === before.board.cells[action.hex] && !tool.used),
        );
        const turnsAway = (seat: number): number => (seat - onTurn + players.length) % players.length;
        expect(turnsAway(owner)).toBe(Math.min(...have.map(turnsAway)));
      });
    }
  });

  it('replays to the same end from its start and its steps', () => {
    for (const { setup, steps, states, events } of GAMES) {
      const again: Outcome = replay(setup, steps);
      expect(again.state).toEqual(states.at(-1));
      expect(again.events).toEqual(events);
    }
  });

  it('is where it was when a turn is started over, with the same market to come (Q51)', () => {
    for (const { setup, steps, states } of GAMES.slice(0, 40)) {
      for (const [played, { turn }] of states.entries()) {
        const back = endedTurns(steps.slice(0, played));
        const { state } = replay(setup, back);
        // An ended game ended its turn, but its last action is not an `endTurn` when it was a dig.
        if (states[played]?.result === null) expect(state).toEqual(states.find((other) => other.turn.number === turn.number));
        // Nothing drawn is lost with the steps that go.
        expect(steps.slice(back.length, played).flatMap(({ draws }) => draws)).toEqual([]);
      }
    }
  });

  it('is plain data, the same after being written as JSON and read back', () => {
    for (const { setup, steps, states } of GAMES.slice(0, 40)) {
      for (const state of states) expect(JSON.parse(JSON.stringify(state))).toEqual(state);
      const kept = JSON.parse(JSON.stringify({ setup, steps })) as { setup: GameSetup; steps: Step[] };
      expect(replay(kept.setup, kept.steps).state).toEqual(states.at(-1));
    }
  });
});

describe('applyAction', () => {
  it('leaves the state it was given as it was', () => {
    for (const { steps, states } of GAMES.slice(0, 40)) {
      for (const [i, { action, draws }] of steps.entries()) {
        const before = states[i] as GameState;
        const copy = structuredClone(before);
        applyAction(before, action, draws);
        expect(before).toEqual(copy);
      }
    }
  });
});

describe('legalActions', () => {
  /** Every action that can be written down for a state, and some that name what is not there. */
  function everyAction(state: GameState): Action[] {
    const places = [-1, ...Array.from({ length: RULES.n_tools_max + 1 }, (_, place) => place)];
    const hexes = Array.from({ length: hexCount(state.board) + 2 }, (_, i) => i - 1);
    const spots = [-1, ...state.market.keys(), state.market.length];
    return [
      ...hexes.map((hex): Action => ({ type: 'dig', hex })),
      ...spots.flatMap((spot) => [null, ...places].map((discard): Action => ({ type: 'buy', spot, discard }))),
      { type: 'endTurn' },
    ];
  }

  it('lists every action the rules accept, once, and nothing they refuse', () => {
    const key = (action: Action): string => JSON.stringify(action);
    for (const { states } of GAMES.slice(0, 25)) {
      for (const state of states) {
        const listed = legalActions(state).map(key);
        const accepted = everyAction(state).filter((action) => whyIllegal(state, action) === null).map(key);
        expect(new Set(listed).size).toBe(listed.length);
        expect(listed.sort()).toEqual(accepted.sort());
      }
    }
  });

  it('agrees with applyAction, which refuses the rest with the reason', () => {
    /** What applyAction says to an action: its refusal, or null when it played it. */
    const answer = (state: GameState, action: Action): string | null => {
      const draws = whyIllegal(state, action) === null ? marketDraws(createRng('answer'), state, action) : [];
      try {
        applyAction(state, action, draws);
        return null;
      } catch (error) {
        if (error instanceof IllegalAction) return error.refusal;
        throw error;
      }
    };
    for (const { states } of GAMES.slice(0, 4)) {
      for (const state of states) {
        expect(everyAction(state).filter((action) => answer(state, action) !== whyIllegal(state, action))).toEqual([]);
      }
    }
  });

  it('is in a fixed order: digs by hex, purchases by spot, then ending the turn', () => {
    for (const { states } of GAMES.slice(0, 25)) {
      for (const state of states) {
        const rank = (action: Action): number[] => {
          if (action.type === 'dig') return [0, action.hex, 0];
          return action.type === 'buy' ? [1, action.spot, action.discard ?? -1] : [2, 0, 0];
        };
        const ranks = legalActions(state).map(rank);
        const byRank = (a: number[], b: number[]): number => a.map((n, i) => n - (b[i] as number)).find((d) => d !== 0) ?? 0;
        expect(ranks).toEqual([...ranks].sort(byRank));
      }
    }
  });
});

describe('the random boards', () => {
  it('cover what the rules turn on', () => {
    // Chains of touching nuggets, digs with every kind of tool, tools got rid of, and tools that reached 0.
    const chains = GAMES.filter(({ events }) => events.some((event, i) => event.type === 'nuggetCollected' && events[i - 1]?.type === 'nuggetCollected'));
    expect(chains.length).toBeGreaterThan(10);
    for (const type of ['feePaid', 'toolDiscarded', 'toolWithdrawn', 'toolArrived'] as const) {
      expect(GAMES.filter(({ events }) => events.some((event) => event.type === type)).length, type).toBeGreaterThan(10);
    }
    expect(GAMES.some(({ setup }) => rowOf(setup.board, nuggets(setup.board)[0] as HexId) === 0)).toBe(true);
  });
});
