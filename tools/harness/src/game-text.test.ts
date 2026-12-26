import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { gameToText } from './game-text.ts';
import { playStandInGame } from './play-game.ts';
import { STAND_INS, type StandIn } from './standin.ts';

const { game } = DEFAULT_CONFIG;

function written(seed: string, players: number, kind: StandIn): string {
  return gameToText(playStandInGame(seed, players, DEFAULT_CONFIG, kind), seed, kind);
}

describe('a game written out', () => {
  /**
   * Adds up every player's coins from the words alone, as a reader would, and
   * holds them against what the text says they have after every turn.
   */
  function audit(text: string): number {
    const has = new Map<string, number>();
    let onTurn = '';
    let checked = 0;
    const pay = (who: string, coins: number): void => {
      has.set(who, (has.get(who) as number) + coins);
    };
    for (const line of text.split('\n')) {
      const start = /^(\w+) starts with (\d+) coins/.exec(line);
      if (start) has.set(start[1] as string, Number(start[2]));
      onTurn = /^Turn \d+: (\w+)$/.exec(line)?.[1] ?? onTurn;
      const fee = /, and pays (\w+) (\d+) coins?$/.exec(line);
      if (fee) {
        pay(onTurn, -Number(fee[2]));
        pay(fee[1] as string, Number(fee[2]));
      }
      const reward = /^ {2}collects the nugget at .*: (\d+) coins?$/.exec(line);
      if (reward) pay(onTurn, Number(reward[1]));
      const price = /^ {2}buys the \w+ tool for (\d+) coins?;/.exec(line);
      if (price) pay(onTurn, -Number(price[1]));

      const standing = /^ {2}((?:\w+ \d+(?:, )?)+)\. The market: /.exec(line)?.[1];
      const end = /^(\w+) has (\d+) coins?, and tools for/.exec(line);
      const said = standing?.split(', ').map((each) => each.split(' ')) ?? (end ? [[end[1], end[2]]] : []);
      for (const [who, coins] of said) {
        expect(has.get(who as string), line).toBe(Number(coins));
        checked++;
      }
    }
    return checked;
  }

  it.each(STAND_INS.flatMap((kind) => [2, 4, 6].map((players) => [kind, players] as const)))(
    'can be checked coin by coin from its words: %s, %i players',
    (kind, players) => {
      const text = written('game-1', players, kind);
      const turns = text.match(/^Turn \d+: /gm)?.length ?? 0;
      // Every player after every turn but the last, and once more at the end.
      expect(audit(text)).toBe(players * turns);
    },
  );

  it('tells every dig, nugget and purchase there was', () => {
    const played = playStandInGame('game-1', 3, DEFAULT_CONFIG, 'uses-all');
    const text = gameToText(played, 'game-1', 'uses-all');
    const events = played.steps.flatMap((step) => step.events);
    for (const [type, line] of [
      ['dug', /^ {2}digs c\d+ r\d+, /gm],
      ['nuggetCollected', /^ {2}collects the nugget at c\d+ r\d+: /gm],
      ['toolBought', /^ {2}buys the /gm],
      ['toolDiscarded', /^ {2}gets rid of /gm],
      ['toolWithdrawn', /^ {2}the \w+ tool on the market reaches 0; /gm],
      ['turnStarted', /^Turn (?!1:)\d+: /gm],
    ] as const) {
      expect(text.match(line)?.length ?? 0, type).toBe(events.filter((event) => event.type === type).length);
    }
  });

  it('opens a round before the turns of its first player, and says who won', () => {
    const text = written('digdug', 2, 'uses-all');
    expect([...text.matchAll(/^Round (\d+)\n\nTurn (\d+): (\w+)$/gm)].slice(0, 3).map(([, ...words]) => words)).toEqual([
      ['1', '1', 'Ann'],
      ['2', '3', 'Ann'],
      ['3', '5', 'Ann'],
    ]);
    expect(text).toMatch(/^(?:Ann wins|Ben wins|Ann and Ben share the victory)\.$/m);
    expect(text).toContain(`Ann starts with ${game.starting_money} coins and tools for `);
  });
});

describe('the reference file (golden/README.md before updating it)', () => {
  it('matches the game for the seed digdug and 2 players', async () => {
    await expect(written('digdug', 2, 'uses-all')).toMatchFileSnapshot('../../../golden/games/digdug-2-players.txt');
  });
});
