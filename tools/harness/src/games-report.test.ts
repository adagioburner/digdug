import { DEFAULT_CONFIG, withGameValues } from '@digdug/config';
import { roundOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { formatDepthsReport, formatGamesReport, gameSeed, measureGames } from './games-report.ts';
import { playStandInGame } from './play-game.ts';

const { game_report } = DEFAULT_CONFIG.engineering;

/** Room for a slow machine: these play whole batches of games. */
const TIMEOUT = 120_000;

describe('measureGames', () => {
  it('counts what a few games show', () => {
    const measure = measureGames(2, DEFAULT_CONFIG, 'uses-all', 4);
    const ends = [1, 2, 3, 4].map((i) => playStandInGame(gameSeed(i), 2, DEFAULT_CONFIG, 'uses-all').end);
    expect(measure).toMatchObject({ players: 2, depth: DEFAULT_CONFIG.game.board_height[2] });
    expect(measure.rounds).toEqual(ends.map(roundOf).sort((a, b) => a - b));
    expect(measure.turns).toBeCloseTo(ends.reduce((sum, { turn }) => sum + turn.number, 0) / 4);
    expect(measure.passedOut).toBe(ends.filter(({ result }) => result?.reason === 'everyone passed').length);
    expect(measure.wins).toEqual([0, 1].map((seat) => ends.filter(({ result }) => result?.winners.includes(seat)).length));
    const richestOf = ends.map(({ players }) => Math.max(...players.map(({ money }) => money)));
    expect(measure.winnersMoney).toBeCloseTo(richestOf.reduce((sum, money) => sum + money, 0) / 4);
  });

  it('finds deeper boards to last longer', () => {
    const rounds = (height: number): number => {
      const measure = measureGames(3, withGameValues(DEFAULT_CONFIG, { board_height: { 3: height } }), 'own-only', 10);
      return measure.rounds.reduce((sum, count) => sum + count, 0);
    };
    expect(rounds(48)).toBeGreaterThan(rounds(24));
  });
});

describe('formatDepthsReport', () => {
  it('has a line for each depth and a column for each number of players', () => {
    const lines = formatDepthsReport(DEFAULT_CONFIG, 1, [10, 20]).split('\n');
    expect(lines[0]).toBe('Rounds a game lasts, on average over 1 game (seed game-1), and how many of the games lasted 10 to 15.');
    const [heading, ...rows] = lines.filter((line) => /^ *(hexes deep|\d)/.test(line)).slice(0, 3);
    expect(heading?.match(/\d players/g)).toEqual(['2 players', '3 players', '4 players', '5 players', '6 players']);
    expect(rows.map((row) => row.trim().split(/ {2,}/).length)).toEqual([6, 6]);
  });
});

describe('the reference file (golden/README.md before updating it)', () => {
  it('matches the report on the game as it is', { timeout: TIMEOUT }, async () => {
    const report = formatGamesReport(DEFAULT_CONFIG, game_report.games);
    await expect(report).toMatchFileSnapshot('../../../golden/games/rounds.txt');
  });
});
