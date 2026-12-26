import { DEFAULT_CONFIG } from '@digdug/config';
import { colOf, hexCount, rowOf } from '@digdug/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import type { HotseatGame } from '../game/hotseat.ts';
import { gameFrom, gameOnBoard, playAtRandom } from '../game/testing.ts';
import { digsNow, nextDigs, rockCosts } from '../game/view.ts';
import { costInShort } from '../game/words.ts';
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

/** Below and beside the first hex are basalt, which nobody has a tool for, and sand. */
const BOARD = `
sa    cl
   sa    cl
ba    cl
   ba    Au
`;

describe('PlayScreen', () => {
  it("shows everyone's money and tools, the market and the costs as the game has them, all the way through", () => {
    for (const players of [DEFAULT_CONFIG.game.players.min, DEFAULT_CONFIG.game.players.max]) {
      const game = gameFrom('digdug', players);
      for (let looks = 0; looks < 12; looks++) {
        const { state } = game.view();
        const drawn = screen(game);
        expect(cards(drawn)).toEqual(
          state.players.map(({ money, tools }) => ({ money, tools: tools.map(({ rock, used }) => (used ? `${rock}, used this turn` : rock)) })),
        );
        expect(all(drawn, /<li class="card on-turn"[^>]*data-seat="(\d+)"/g)).toEqual(state.result === null ? [String(state.onTurn)] : []);
        expect(all(drawn, /class="price">(\d+)</g).map(Number)).toEqual(state.market.flatMap((offer) => offer?.price ?? []));
        expect(all(drawn, /class="(sold)"/g)).toHaveLength(state.turn.bought);
        expect(all(drawn, /class="cost">([^<]*)</g)).toEqual(rockCosts(state).map((cost) => (state.result === null ? costInShort(cost) : '')));
        playAtRandom(game, `look ${looks}`, { actions: 7 });
      }
    }
  });

  it('draws every hex, empties the cleared ones, and says which can be dug now', () => {
    const game = gameFrom('digdug', 2);
    playAtRandom(game, 'digging', { actions: 30 });
    const { state } = game.view();
    const drawn = screen(game);
    const hexes = all(drawn, /<polygon ([^>]*data-hex=[^>]*)>/g);
    expect(hexes).toHaveLength(hexCount(state.board));
    expect(hexes.filter((hex) => hex.includes('data-cell="empty"'))).toHaveLength(state.empty.filter(Boolean).length);
    expect(hexes.filter((hex) => hex.includes('data-dig')).map((hex) => Number(/data-hex="(\d+)"/.exec(hex)?.[1]))).toEqual(digsNow(state));
  });

  it('marks where a turn can go on once it has begun to dig, and not before (Q55)', () => {
    const game = gameOnBoard(BOARD, [['sand', 'clay'], ['sand', 'clay']]);
    expect(nextDigs(game.view().state)).toEqual([]);
    expect(screen(game)).not.toContain('marked-hexes');
    game.act({ type: 'dig', hex: 0 });
    const { state } = game.view();
    const marks = /<g class="marked-hexes[^>]*>.*?<\/g>/.exec(screen(game))?.[0] ?? '';
    // A side of a hex is a line of its own, twice over: white inside dark.
    expect(nextDigs(state).map((hex) => [colOf(state.board, hex), rowOf(state.board, hex)])).toEqual([[1, 0]]);
    expect(marks.match(/M/g)).toHaveLength(2 * 6);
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
