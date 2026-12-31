import { DEFAULT_CONFIG } from '@digdug/config';
import { type GameState, hexCount, toolsAtHand } from '@digdug/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { HotseatGame } from '../game/hotseat.ts';
import { gameFrom, gameOnBoard, playAtRandom, withComputers } from '../game/testing.ts';
import { digsNow } from '../game/view.ts';
import { coins } from '../game/words.ts';
import { PlayScreen } from './PlayScreen.tsx';

/** The screen's markup, without the marks React leaves between two pieces of text. */
const screen = (game: HotseatGame): string => renderToStaticMarkup(<PlayScreen source={game} onNewGame={() => {}} />).replaceAll('<!-- -->', '');

const all = (drawn: string, pattern: RegExp): string[] => [...drawn.matchAll(pattern)].map(([, found]) => found as string);

/** What the screen says of each player: their money, and their tools with those used. */
function cards(drawn: string): { money: number; tools: string[] }[] {
  return all(drawn, /<li class="card[^>]*>(.*?<\/ul>)/g).map((card) => ({
    money: Number(all(card, /class="money"[^>]*>(\d+)</g)[0]),
    tools: all(card, /<span class="unseen">([^<]*)</g),
  }));
}

/** The tools shown beside the board, once for each place they are shown in: the player on turn's own, and everyone else's by seat. */
const besideTheBoard = (drawn: string) =>
  all(drawn, /<div class="tools-left"[^>]*>(.*?)<\/div>/g).map((band) => ({
    own: all(band, /<li class="tool">.*?<span>([^<]*)<\/span>/g),
    others: [...band.matchAll(/<li([^>]*) data-seat="(\d+)">(.*?)<\/ul>/g)].map(([, attributes, seat, theirs]) => ({
      seat: Number(seat),
      canPay: !attributes?.includes('cannot-pay'),
      tools: all(theirs as string, /<span class="unseen">([^<]*)</g),
    })),
  }));

/** The same, as the rules have it. */
function leftInTheTurn(state: GameState): ReturnType<typeof besideTheBoard>[number] {
  const [own, ...others] = toolsAtHand(state).map(({ owner, canPay, tools }) => ({ seat: owner, canPay, tools: tools.map(({ rock }) => rock as string) }));
  return { own: own?.tools ?? [], others };
}

/** Below and beside the first hex are basalt, which nobody has a tool for, and sand. */
const BOARD = `
sa    cl
   sa    cl
ba    cl
   ba    Au
`;

describe('PlayScreen', () => {
  it("shows everyone's money and tools and the market as the game has them, all the way through", () => {
    for (const players of [DEFAULT_CONFIG.game.players.min, DEFAULT_CONFIG.game.players.max]) {
      const game = gameFrom('digdug', players);
      for (let looks = 0; looks < 12; looks++) {
        const { state } = game.view();
        const drawn = screen(game);
        expect(cards(drawn)).toEqual(
          state.players.map(({ money, tools }) => ({ money, tools: tools.map(({ rock, used }) => (used ? `${rock}, used this turn` : rock)) })),
        );
        const left = leftInTheTurn(state);
        expect(besideTheBoard(drawn)).toEqual(state.result === null ? [left, left] : []);
        expect(all(drawn, /<li class="card on-turn"[^>]*data-seat="(\d+)"/g)).toEqual(state.result === null ? [String(state.onTurn)] : []);
        expect(all(drawn, /class="price">(\d+)</g).map(Number)).toEqual(state.market.flatMap((offer) => offer?.price ?? []));
        expect(all(drawn, /class="(sold)"/g)).toHaveLength(state.turn.bought);
        playAtRandom(game, `look ${looks}`, { actions: 7 });
      }
    }
  });

  it('draws every hex, empties the cleared ones, and says which can be dug now and for how much', () => {
    const game = gameFrom('digdug', 2);
    playAtRandom(game, 'digging', { actions: 30 });
    const { state } = game.view();
    const drawn = screen(game);
    const hexes = all(drawn, /<polygon ([^>]*data-hex=[^>]*)>/g);
    expect(hexes).toHaveLength(hexCount(state.board));
    expect(hexes.filter((hex) => hex.includes('data-cell="empty"'))).toHaveLength(state.empty.filter(Boolean).length);
    const costs = hexes.flatMap((hex) => {
      const cost = /data-dig="(\d+)"/.exec(hex)?.[1];
      return cost === undefined ? [] : [[Number(/data-hex="(\d+)"/.exec(hex)?.[1]), Number(cost)]];
    });
    expect(costs).toEqual([...digsNow(state)]);
  });

  it('outlines every hex that can be dug, from the start of the turn, the free ones apart from those for a coin (Q55)', () => {
    const outlined = (drawn: string, which: string): number => all(drawn, new RegExp(`<path class="${which}" d="([^"]*)"`, 'g'))[0]?.match(/M/g)?.length ?? 0;
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'clay']]);
    // Sand, sand, clay and clay lie on top with nothing dug, each for a tool of Ann's own.
    expect([...digsNow(game.view().state).values()]).toEqual([0, 0, 0, 0]);
    expect([outlined(screen(game), 'free'), outlined(screen(game), 'paid')]).toEqual([4, 0]);
    game.act({ type: 'dig', hex: 0 });
    // Then only the sand beside it is left to go on to, and that takes Ben's tool.
    expect([...digsNow(game.view().state).values()]).toEqual([1]);
    expect([outlined(screen(game), 'free'), outlined(screen(game), 'paid')]).toEqual([0, 1]);
  });

  it("has everyone's tools left for the turn right above the board and right below it, and takes a used one away (Q61)", () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'clay'], ['ice', 'ice']]);
    const both = (own: string[], bens: string[]) => {
      const band = { own, others: [{ seat: 1, canPay: true, tools: bens }, { seat: 2, canPay: true, tools: ['ice', 'ice'] }] };
      return [band, band];
    };
    expect(screen(game)).toMatch(/<div class="tools-left"((?!<\/div>).)*<\/div><div class="play-board"/);
    expect(screen(game)).toMatch(/<\/svg><\/div><div class="tools-left"/);
    expect(besideTheBoard(screen(game))).toEqual(both(['sand', 'clay'], ['sand', 'clay']));
    game.act({ type: 'dig', hex: 0 });
    expect(besideTheBoard(screen(game))).toEqual(both(['clay'], ['sand', 'clay']));
    // The sand beside it takes Ben's tool.
    game.act({ type: 'dig', hex: 1 });
    expect(besideTheBoard(screen(game))).toEqual(both(['clay'], ['clay']));
    game.startOver();
    expect(besideTheBoard(screen(game))).toEqual(both(['sand', 'clay'], ['sand', 'clay']));
  });

  it("says what the others' tools cost, and greys them for a player who has too few coins (Q61)", () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'clay']]);
    const greyed = (): boolean[] => besideTheBoard(screen(game)).flatMap(({ others }) => others.map(({ canPay }) => !canPay));
    expect(all(screen(game), /<p class="price">([^<]*)</g)).toEqual(new Array(2).fill(`Others’ tools, ${coins(DEFAULT_CONFIG.game.excavator_fee)} each`));
    expect(greyed()).toEqual([false, false]);
    // All five tools of the market, at 10 each, take the 50 coins. The first three fill the excavator.
    for (let spot = 0; spot < 5; spot++) game.act({ type: 'buy', spot, discard: spot < 3 ? null : 0 });
    expect(game.view().state.players[0]?.money).toBe(0);
    expect(greyed()).toEqual([true, true]);
  });

  it('offers Start over once something was done in the turn, above the board and below it (Q51)', () => {
    const buttons = (drawn: string) => all(drawn, /<button type="button"([^>]*)>Start over</g).map((attributes) => attributes.includes('disabled'));
    const game = gameFrom('digdug', 2);
    expect(buttons(screen(game))).toEqual([true, true]);
    game.act({ type: 'buy', spot: 0, discard: null });
    expect(buttons(screen(game))).toEqual([false, false]);
    game.startOver();
    expect(buttons(screen(game))).toEqual([true, true]);
  });

  it('only shows the game while a computer is on turn: its thoughts, and then its turn playing out (GDD §11.7)', () => {
    const game = withComputers(gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'clay']]), [25, null]);
    const words = (drawn: string): string[] => all(drawn, /<div class="turn-bar"><p[^>]*>([^<]*)</g);
    const buttons = (drawn: string): string[] => all(drawn.replace(/<div class="market".*?<\/div>/, ''), /<button[^>]*>([^<]*)</g);
    const taps = (drawn: string): number => all(drawn, /(data-dig=|<path class="(?:free|paid)" d="M)/g).length + all(drawn, /<div class="market"(.*?)<\/div>/g).join().split('<button').slice(1).filter((offer) => !offer.includes('disabled')).length;

    const thinking = screen(game);
    expect(words(thinking)).toEqual(['Ann is thinking…', 'Ann is thinking…']);
    expect(all(thinking, /class="time" style="animation-duration:([^"]*)"/g)).toEqual(['25s', '25s']);
    expect(buttons(thinking)).toEqual(['Menu']);
    expect(taps(thinking)).toBe(0);
    // A tool looks as dear as it is, though nobody can tap it.
    expect(thinking).not.toContain('cannot-buy');

    game.act({ type: 'dig', hex: 0 });
    const playing = screen(game);
    expect(words(playing)).toEqual(['Ann’s turn', 'Ann’s turn']);
    expect(buttons(playing)).toEqual(['Menu']);
    expect(taps(playing)).toBe(0);

    game.act({ type: 'endTurn' });
    expect(buttons(screen(game))).toEqual(['Menu', 'Start over', 'Pass', 'Start over', 'Pass']);
    expect(taps(screen(game))).toBeGreaterThan(0);
  });

  it('opens on the end card when the game is over, the most money first', () => {
    const game = gameFrom('digdug', 3);
    playAtRandom(game, 'to the end');
    const { state } = game.view();
    expect(state.result).not.toBeNull();
    const card = /<dialog[^>]*class="end".*<\/dialog>/.exec(screen(game))?.[0] ?? '';
    const shown = all(card, /class="money">(\d+) coins?</g).map(Number);
    expect(shown).toEqual(state.players.map(({ money }) => money).sort((a, b) => b - a));
    expect(all(card, /<li( class="winner")?>/g).filter(Boolean)).toHaveLength(state.result?.winners.length ?? 0);
  });
});
