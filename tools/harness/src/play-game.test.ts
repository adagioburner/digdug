import { DEFAULT_CONFIG } from '@digdug/config';
import { type GameEvent, nuggets, replay } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { playStandInGame } from './play-game.ts';
import { STAND_INS } from './standin.ts';

const { game } = DEFAULT_CONFIG;
const each = Array.from({ length: game.players.max - game.players.min + 1 }, (_, i) => game.players.min + i);
const cases = STAND_INS.flatMap((kind) => each.map((players) => ({ kind, players })));

/** Whole games on the boards the game is played on. */
const GAMES = cases.flatMap(({ kind, players }) =>
  ['digdug', 'game-1', 'game-2'].map((seed) => ({ kind, players, seed, played: playStandInGame(seed, players, DEFAULT_CONFIG, kind) })),
);

const all = <T extends GameEvent['type']>(events: readonly GameEvent[], type: T): Extract<GameEvent, { type: T }>[] =>
  events.filter((event): event is Extract<GameEvent, { type: T }> => event.type === type);

describe('a whole game on a generated board', () => {
  it('plays from start to a winner or a shared win, at every number of players', () => {
    for (const { players, played } of GAMES) {
      const { result } = played.end;
      expect(result?.winners.length).toBeGreaterThan(0);
      expect(played.end.players).toHaveLength(players);
      const most = Math.max(...played.end.players.map(({ money }) => money));
      expect(result?.winners.every((seat) => played.end.players[seat]?.money === most)).toBe(true);
    }
  });

  it('keeps every coin accounted for', () => {
    for (const { players, played } of GAMES) {
      const events = played.steps.flatMap((step) => step.events);
      const paid = all(events, 'toolBought').reduce((sum, { price }) => sum + price, 0);
      const held = played.end.players.reduce((sum, { money }) => sum + money, 0);
      expect(held).toBe(players * game.starting_money + all(events, 'nuggetCollected').length * game.nugget_reward - paid);
    }
  });

  it('collects one nugget at most with one dig, since the boards keep them apart (Q27)', () => {
    for (const { played } of GAMES) {
      for (const { events } of played.steps) expect(all(events, 'nuggetCollected').length).toBeLessThanOrEqual(1);
      expect(played.end.nuggetsLeft === 0).toBe(played.end.result?.reason === 'last nugget');
    }
    expect(GAMES.some(({ played }) => nuggets(played.setup.board).length > 0 && played.end.nuggetsLeft === 0)).toBe(true);
  });

  it('replays to the same end from its start and its steps, and comes out the same from the same seed', () => {
    for (const { kind, players, seed, played } of GAMES) {
      expect(replay(played.setup, played.steps).state).toEqual(played.end);
      expect(playStandInGame(seed, players, DEFAULT_CONFIG, kind).steps).toEqual(played.steps);
    }
  });

  it('pays no fee between stand-ins that dig with their own tools only', () => {
    for (const { kind, played } of GAMES) {
      const fees = all(played.steps.flatMap((step) => step.events), 'feePaid');
      if (kind === 'own-only') expect(fees).toEqual([]);
      else expect(fees.length).toBeGreaterThan(0);
    }
  });
});
