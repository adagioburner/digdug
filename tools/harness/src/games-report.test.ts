import { DEFAULT_CONFIG, withGameValues } from '@digdug/config';
import { roundOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { isBlocked } from './blocked.ts';
import { formatDepthsReport, formatGamesReport, gameSeed, measureGames } from './games-report.ts';
import { playStandInGame } from './play-game.ts';

const { game_report } = DEFAULT_CONFIG.engineering;

/** Room for a slow machine: these play whole batches of games. */
const TIMEOUT = 120_000;

describe('measureGames', () => {
  it('counts what a few games show', () => {
    const measure = measureGames(2, DEFAULT_CONFIG, 4);
    const ends = [1, 2, 3, 4].map((i) => playStandInGame(gameSeed(i), 2, DEFAULT_CONFIG).end);
    expect(measure).toMatchObject({ players: 2, depth: DEFAULT_CONFIG.game.board_height[2] });
    expect(measure.turns).toEqual(ends.map(({ turn }) => turn.number).sort((a, b) => a - b));
    expect(measure.rounds).toBeCloseTo(ends.reduce((sum, end) => sum + roundOf(end), 0) / 4);
    expect(measure.passedOut).toBe(ends.filter(({ result }) => result?.reason === 'everyone passed').length);
    expect(measure.wins).toEqual([0, 1].map((seat) => ends.filter(({ result }) => result?.winners.includes(seat)).length));
    const richestOf = ends.map(({ players }) => Math.max(...players.map(({ money }) => money)));
    expect(measure.winnersMoney).toBeCloseTo(richestOf.reduce((sum, money) => sum + money, 0) / 4);
  });

  it('counts the turns that began blocked, and the games with one (Q62)', () => {
    // As the game was when Andrei raised it, with several tools for one rock on the market, and rocks in layers.
    const before = withGameValues(DEFAULT_CONFIG, { market_rocks_differ: false, rocks_by_depth: true });
    const measure = measureGames(2, before, 4);
    // No game begins blocked, so every turn that did is what the end of another turn left.
    const each = [1, 2, 3, 4].map((i) => {
      const { steps } = playStandInGame(gameSeed(i), 2, before);
      return steps.filter(({ action, state }) => action.type === 'endTurn' && state.result === null && isBlocked(state)).length;
    });
    expect(each).toEqual([0, 0, 2, 0]);
    expect(measure.blocked).toBe(1);
    expect(measure.turnsBlocked).toBeCloseTo(2 / measure.turns.reduce((sum, count) => sum + count, 0));
  });

  it('finds deeper boards to last longer', () => {
    const turns = (height: number): number => {
      const measure = measureGames(3, withGameValues(DEFAULT_CONFIG, { board_height: { 3: height } }), 10);
      return measure.turns.reduce((sum, count) => sum + count, 0);
    };
    expect(turns(48)).toBeGreaterThan(turns(24));
  });
});

describe('formatDepthsReport', () => {
  it('has a line for each depth and a column for each number of players', () => {
    const lines = formatDepthsReport(DEFAULT_CONFIG, 1, [10, 20]).split('\n');
    expect(lines[0]).toBe('Turns a game lasts, on average over 1 game (seed game-1).');
    const [heading, ...rows] = lines.filter((line) => /^ *(hexes deep|\d)/.test(line)).slice(0, 3);
    expect(heading?.match(/\d players/g)).toEqual(['2 players', '3 players', '4 players', '5 players', '6 players']);
    expect(rows.map((row) => row.trim().split(/ {2,}/).length)).toEqual([6, 6]);
  });
});

describe('the reference file (golden/README.md before updating it)', () => {
  it('matches the report on the game as it is', { timeout: TIMEOUT }, async () => {
    const report = formatGamesReport(DEFAULT_CONFIG, game_report.games);
    await expect(report).toMatchFileSnapshot('../../../golden/games/game-lengths.txt');
  });
});
