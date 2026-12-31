import { DEFAULT_CONFIG, type RockType, withGameValues } from '@digdug/config';
import { applyAction, boardFromText, createGame, type GameState, hexId, rulesOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { isBlocked } from './blocked.ts';
import { playStandInGame } from './play-game.ts';

const rules = rulesOf(DEFAULT_CONFIG.game);

/** What fills the market of a test: tools for rocks that are of no use in it. */
const OF_NO_USE: readonly RockType[] = ['sand', 'ice', 'limestone', 'slate', 'basalt'];

/** A game in its first turn, with these tools for each seat, and these on the market with others of no use. */
function game(text: string, tools: RockType[][], market: RockType[] = [], money = 50): GameState {
  const start = createGame({
    rules,
    board: boardFromText(text),
    tools: tools.map((): RockType[] => ['basalt', 'basalt']),
    market: [...market, ...OF_NO_USE].slice(0, rules.market_size),
  });
  return { ...start, players: tools.map((own) => ({ money, tools: own.map((rock) => ({ rock, used: false })) })) };
}

describe('whether a game is blocked', () => {
  // The one nugget is under three hexes of clay. Sand and granite are all that is on top.
  const board = `
sa    gr    sa
   gr    gr
sa    cl    sa
   gr    gr
gr    cl    gr
   gr    gr
gr    cl    gr
   gr    gr
gr    Au    gr
   gr    gr
`;

  it('is not while tools for the whole way are in the excavator of whoever is on turn', () => {
    expect(isBlocked(game(board, [['granite'], []]))).toBe(false);
  });

  it('is not when it takes the tools of several players, over several turns', () => {
    const state = game(`
sa    gr    gr
   gr    gr
sa    gr    gr
   cl    gr
gr    cl    gr
   Au    gr
`, [['sand'], ['clay']]);
    expect(isBlocked(state)).toBe(false);
    expect(isBlocked({ ...state, players: state.players.map(({ money }) => ({ money, tools: [] })) })).toBe(true);
  });

  it('is not while the market has the tool that is lacking, whatever it costs and whoever has the coins', () => {
    expect(isBlocked(game(board, [['sand'], ['clay']]))).toBe(true);
    expect(isBlocked(game(board, [['sand'], ['clay']], ['granite']))).toBe(false);
    expect(isBlocked(game(board, [['sand'], ['clay']], ['granite'], 0))).toBe(false);
  });

  it('is when there is still something to dig, but nothing that leads to a nugget', () => {
    const state = game(board, [['sand'], ['clay']]);
    const dug = applyAction(state, { type: 'dig', hex: hexId(state.board, 0, 0) }).state;
    expect(isBlocked(dug)).toBe(true);
  });

  it('starts from what is exposed, and not from the surface only', () => {
    const state = game(board, [['clay'], []]);
    const opened = hexId(state.board, 2, 0);
    const empty = state.empty.map((each, hex) => each || hex === opened);
    expect(isBlocked(state)).toBe(true);
    expect(isBlocked({ ...state, empty })).toBe(false);
  });

  it('counts nothing for a spot whose tool was bought this turn, and the tool for whoever bought it', () => {
    const state = game(board, [['sand'], []], ['granite']);
    const bought = applyAction(state, { type: 'buy', spot: 0, discard: null }).state;
    expect(bought.market[0]).toBeNull();
    expect(isBlocked(bought)).toBe(false);
    expect(isBlocked({ ...bought, players: state.players })).toBe(true);
  });

  it('is in a whole game until a tool for another rock comes onto the market', () => {
    // As the game was when Andrei raised it (Q62), with several tools for one rock on the market, and rocks in layers.
    const before = withGameValues(DEFAULT_CONFIG, { market_rocks_differ: false, rocks_by_depth: true });
    const { steps } = playStandInGame('game-3', 2, before);
    const turns = steps.filter(({ action }) => action.type === 'endTurn').map(({ state }) => state);
    const blocked = turns.filter(isBlocked).map(({ turn }) => turn.number);
    expect(blocked).toEqual([16, 17]);
    // Nobody has a tool for slate until one comes, as turn 17 ends.
    const onTheMarket = (turn: number): (RockType | undefined)[] =>
      turns.find((state) => state.turn.number === turn)?.market.map((offer) => offer?.rock) ?? [];
    expect(onTheMarket(17)).not.toContain('slate');
    expect(onTheMarket(18)).toContain('slate');
  });
});
