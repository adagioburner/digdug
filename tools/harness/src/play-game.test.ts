import { DEFAULT_CONFIG } from '@digdug/config';
import { type GameEvent, nuggets, replay } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { playStandInGame } from './play-game.ts';

const { game } = DEFAULT_CONFIG;
const EACH = Array.from({ length: game.players.max - game.players.min + 1 }, (_, i) => game.players.min + i);

/** Whole games on the boards the game is played on. */
const GAMES = EACH.flatMap((players) =>
  ['digdug', 'game-1', 'game-2', 'game-3'].map((seed) => ({ players, seed, played: playStandInGame(seed, players, DEFAULT_CONFIG) })),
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
    for (const { players, seed, played } of GAMES) {
      expect(replay(played.setup, played.steps).state).toEqual(played.end);
      expect(playStandInGame(seed, players, DEFAULT_CONFIG).steps).toEqual(played.steps);
    }
  });

  it("has the players use each other's tools, as the game means them to (Q50)", () => {
    for (const { played } of GAMES) expect(all(played.steps.flatMap((step) => step.events), 'feePaid').length).toBeGreaterThan(0);
  });
});
