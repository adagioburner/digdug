import { describe, expect, it } from 'vitest';

import type { HotseatGame } from './hotseat.ts';
import { journal } from './journal.ts';
import { gameFrom, gameOnBoard, playAtRandom } from './testing.ts';

const BOARD = `
sa    cl    ic
   sa    cl
sa    cl    ic
   Au    cl
sa    cl    ic
   sa    Au
`;
const logOf = (game: HotseatGame) => journal(game.view(), game.seats);

describe('journal', () => {
  it('starts with the turn being played, with nothing done in it', () => {
    expect(logOf(gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]))).toEqual([
      { turn: 1, round: 1, seat: 0, lines: [], money: null, result: null },
    ]);
  });

  it('tells each dig with whose tool and what was paid, each nugget, and the money after the turn', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    game.act({ type: 'dig', hex: 0 });
    // The top of the second column lies over the nugget.
    game.act({ type: 'dig', hex: 1 });
    game.act({ type: 'endTurn' });
    expect(logOf(game)[0]).toEqual({
      turn: 1,
      round: 1,
      seat: 0,
      lines: ['Dug sand with their own tool.', "Dug sand with Ben's tool and paid Ben 1 coin.", 'Collected a nugget: 5 coins.'],
      money: [54, 51],
      result: null,
    });
    expect(logOf(game)[1]).toMatchObject({ turn: 2, round: 1, seat: 1, lines: [], money: null });
  });

  it('tells a purchase, one got rid of, a pass, and at the end of the turn what came in place of each tool bought', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']], 'm');
    const rocks = () => game.view().state.market.map((offer) => offer?.rock);
    const sold = rocks();
    for (let i = 0; i < 3; i++) game.act({ type: 'buy', spot: i, discard: null });
    game.act({ type: 'buy', spot: 3, discard: 0 });
    // Nothing is said of the market while the turn goes on, since nothing is shown of it (Q51).
    expect(logOf(game)[0]?.lines).toHaveLength(5);
    game.act({ type: 'endTurn' });
    const came = rocks();
    game.act({ type: 'endTurn' });
    const [turn, pass] = logOf(game);
    expect(turn?.lines).toEqual([
      ...[0, 1, 2].map((i) => `Bought the ${sold[i]} tool for 10 coins.`),
      'Got rid of a sand tool.',
      `Bought the ${sold[3]} tool for 10 coins.`,
      ...[0, 1, 2, 3].map((i) => expect.stringMatching(new RegExp(`^An? ${came[i]} tool came onto the market at 10, for one bought\\.$`))),
    ]);
    expect(pass).toMatchObject({ seat: 1, lines: ['Passed.'], money: [10, 50] });
  });

  it('leaves out a turn that was started over', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    game.act({ type: 'dig', hex: 0 });
    game.startOver();
    expect(logOf(game)[0]?.lines).toEqual([]);
  });

  it('tells of a market tool that reached 0, with the turn it did so at the end of', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'ice']]);
    // A purchase now and then keeps everyone from passing in a row, and leaves the first four tools to fall.
    for (let turn = 1; turn <= 10; turn++) {
      if (turn % 2 === 1 && turn < 9) game.act({ type: 'buy', spot: 4, discard: game.view().state.players[0]?.tools.length === 5 ? 0 : null });
      else if (turn === 9) game.act({ type: 'dig', hex: 0 });
      game.act({ type: 'endTurn' });
    }
    const tenth = logOf(game).find(({ turn }) => turn === 10);
    expect(tenth?.lines).toHaveLength(5);
    expect(tenth?.lines[1]).toMatch(/^The \w+ tool on the market reached 0\. An? \w+ tool came onto the market at 10\.$/);
  });

  it.each([
    ['the last nugget', 'last nugget'],
    ['everyone passing', 'everyone passed'],
  ])('ends with %s, on the turn that ended the game', (_, reason) => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['clay', 'clay']]);
    if (reason === 'everyone passed') {
      for (let i = 0; i < 2; i++) game.act({ type: 'endTurn' });
    } else {
      // Down the lowered second column's nugget, then down the fourth to the last one.
      for (const hex of [1, 2]) game.act({ type: 'dig', hex });
      game.act({ type: 'dig', hex: 3 });
      game.act({ type: 'dig', hex: 8 });
    }
    const last = logOf(game).at(-1);
    expect(last?.result?.reason).toBe(reason);
    expect(last?.money).toEqual(game.view().state.players.map(({ money }) => money));
  });

  it('has one entry for each turn, whatever is played', () => {
    for (const players of [2, 5]) {
      const game = gameFrom(`log-${players}`, players);
      playAtRandom(game, 'a');
      const { state } = game.view();
      const entries = logOf(game);
      expect(entries.map(({ turn }) => turn)).toEqual(Array.from({ length: state.turn.number }, (_, i) => i + 1));
      expect(entries.map(({ seat }) => seat)).toEqual(entries.map((_, i) => i % players));
      expect(entries.map(({ round }) => round)).toEqual(entries.map((_, i) => Math.floor(i / players) + 1));
      expect(entries.filter(({ result }) => result !== null)).toEqual([entries.at(-1)]);
      expect(entries.every(({ lines }) => lines.length > 0)).toBe(true);
    }
  });
});
