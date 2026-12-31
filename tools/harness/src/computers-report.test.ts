import { versionOf } from '@digdug/ai';
import { DEFAULT_CONFIG } from '@digdug/config';
import { applyAction, createGame, whyIllegal } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { computer, isPlayer, type Tally } from './computer.ts';
import { computerGameToText } from './computer-text.ts';
import { type Batch, formatComputersReport, jobsOf, playBatch, playJob } from './computers-report.ts';
import { playGame } from './play-game.ts';

/** Room for a slow machine: these play whole games of thought. */
const TIMEOUT = 120_000;
const time = { imagined: 40 } as const;

function batchOf(change: Partial<Batch>): Batch {
  return { boards: 2, players: 2, time, names: ['computer'], ...change };
}

describe('games between computers', () => {
  it.each([2, 3, 4, 5, 6])('end, with %i players, and every action in them is legal', { timeout: TIMEOUT }, (players) => {
    const tally: Tally = { imagined: [] };
    const seat = computer(versionOf(DEFAULT_CONFIG.play), time, 'ends', DEFAULT_CONFIG, tally);
    const { setup, steps, end } = playGame('ends', new Array(players).fill(seat), DEFAULT_CONFIG);
    let state = createGame(setup);
    for (const { action, draws } of steps) {
      expect(whyIllegal(state, action)).toBeNull();
      state = applyAction(state, action, draws).state;
    }
    expect(state).toEqual(end);
    expect(end.result?.winners.length).toBeGreaterThan(0);
    // Each turn was thought out once, for as many games as it was given.
    expect(tally.imagined).toEqual(new Array(end.turn.number).fill(time.imagined));
  });

  it('are won by the computer against the stand-ins, far more often than not', { timeout: TIMEOUT }, async () => {
    const results = await playBatch(batchOf({ boards: 8, time: { imagined: 150 }, names: ['computer', 'standins'] }), DEFAULT_CONFIG);
    const won = results.filter(({ job, game }) => game.winners.includes(job.seat)).length;
    // It wins 98% with more thought (docs/plans/PHASE_4.md §3e). A computer that broke would win about half.
    expect(won).toBeGreaterThanOrEqual(12);
  });
});

describe('a batch', () => {
  it('plays every board once, or once from every seat for two kinds of player', () => {
    expect(jobsOf(batchOf({ boards: 3 }))).toEqual([{ board: 1, seat: 0 }, { board: 2, seat: 0 }, { board: 3, seat: 0 }]);
    expect(jobsOf(batchOf({ boards: 2, players: 3, names: ['computer', 'standins'] }))).toHaveLength(6);
  });

  it('gives the same on every core as in a row, and calls after each game', { timeout: TIMEOUT }, async () => {
    const batch = batchOf({ players: 3, names: ['computer', 'nuggetsWeighed=3'] });
    let calls = 0;
    const results = await playBatch(batch, DEFAULT_CONFIG, () => calls++);
    expect(results).toEqual(jobsOf(batch).map((job) => playJob(batch, job, DEFAULT_CONFIG)));
    expect(calls).toBe(6);
  });

  it('refuses a player there is not', async () => {
    await expect(playBatch(batchOf({ names: ['nobody'] }), DEFAULT_CONFIG)).rejects.toThrow('no player');
  });

  it('is reported with the machine, the wins by seat, and who beat whom', () => {
    const batch = batchOf({ names: ['computer', 'standins'] });
    const report = formatComputersReport(batch, jobsOf(batch).map((job) => playJob(batch, job, DEFAULT_CONFIG)), DEFAULT_CONFIG);
    expect(report).toContain('4 games with 2 players on seeds game-1 to game-2, every board from every seating.');
    expect(report).toContain('On average it came to 40 imagined games on the first turn, and 40 a turn over the whole game.');
    expect(report).toContain(`Node ${process.versions.node}`);
    expect(report).toMatch(/Games won by each seat, .*: \d+%, \d+%\./);
    expect(report).toMatch(/computer, in one seat against 1 of standins, won \d+% of the games/);
  });
});

describe('the name of a player', () => {
  it('is the stand-ins, the computer, or the computer with other numbers', () => {
    for (const name of ['standins', 'computer', 'nuggetsWeighed=5', 'nuggetsWeighed=5,roundsAhead=6']) expect(isPlayer(name), name).toBe(true);
    for (const name of ['', 'human', 'nuggetsWeighed', 'nuggetsWeighed=0', 'nuggetsWeighed=5,', 'toString=5']) expect(isPlayer(name), name).toBe(false);
  });
});

describe('a game between computers in words', () => {
  it('says before each turn what was weighed, and what was done', () => {
    const text = computerGameToText('words', 2, time, DEFAULT_CONFIG);
    expect(text).toMatch(/^# The game for the seed "words" and 2 players, played by computers\./);
    const turns = text.match(/^Turn \d+: \w+$/gm) ?? [];
    const weighed = text.match(/^ {2}weighs .*ending the turn \d+x at \d\.\d\d/gm) ?? [];
    expect(turns.length).toBeGreaterThan(4);
    expect(weighed).toHaveLength(turns.length);
  });
});
