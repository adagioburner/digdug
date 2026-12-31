import type { GameState } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { gameOn } from '../../core/src/testing.ts';
import { score } from './score.ts';

const board = `
sa    sa
   sa
sa    Au
   sa
`;

function holding(money: readonly number[], result: GameState['result'] = null): GameState {
  return { ...gameOn(board, { tools: money.map(() => ['sand', 'clay']), money }), result };
}

describe('the score of an imagined game (Q33, part c)', () => {
  it('is 1 for a win, its share of 1 for a shared one and 0 for a loss, by however much', () => {
    const won = holding([51, 50, 20], { reason: 'last nugget', winners: [0] });
    expect([0, 1, 2].map((seat) => score(won, seat))).toEqual([1, 0, 0]);
    const shared = holding([50, 50, 20], { reason: 'everyone passed', winners: [0, 1] });
    expect([0, 1, 2].map((seat) => score(shared, seat))).toEqual([0.5, 0.5, 0]);
    const level = holding([50, 50, 50, 50], { reason: 'everyone passed', winners: [0, 1, 2, 3] });
    expect(score(level, 2)).toBe(0.25);
  });

  it('is by the lead over the richest other player where the game was cut short', () => {
    expect(score(holding([50, 50]), 0)).toBe(0.5);
    expect(score(holding([51, 50]), 0)).toBe(0.75);
    expect(score(holding([50, 51]), 0)).toBe(0.25);
    expect(score(holding([55, 50, 20]), 0)).toBeCloseTo(11 / 12);
    expect(score(holding([55, 50, 20]), 2)).toBeCloseTo((-35 / 36 + 1) / 2);
  });

  it('is more for a coin more, and never as good as a win or as bad as a loss', () => {
    const scores = Array.from({ length: 101 }, (_, money) => score(holding([money, 50]), 0));
    for (const [i, value] of scores.entries()) if (i > 0) expect(value).toBeGreaterThan(scores[i - 1] ?? 1);
    expect(scores[0]).toBeGreaterThan(0);
    expect(scores.at(-1)).toBeLessThan(1);
  });
});
