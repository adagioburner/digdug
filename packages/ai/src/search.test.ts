import { createRng, type Rng } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { type Imagination, lookedAtMost, type Place, type Search, type SearchOptions, startSearch } from './search.ts';

/** A toy game: a few choices in a row, each a number, and a score for all of them together. */
type Choices = readonly number[];

function toy(depth: number, width: number, score: (choices: Choices, rng: Rng) => number): Imagination<Choices, number> {
  let dice = createRng('unused');
  const all = Array.from({ length: width }, (_, branch) => branch);
  return {
    weigh: (choices) => (choices.length < depth ? all : []),
    nameOf: (branch) => branch,
    follow: (choices, branch, rng) => {
      dice = rng;
      return [...choices, branch];
    },
    playOn: (choices, rng) => {
      dice = rng;
      const rest = Array.from({ length: depth - choices.length }, () => rng.nextInt(width));
      return [...choices, ...rest];
    },
    score: (choices) => score(choices, dice),
  };
}

/** A search that imagines so many games: its clock is the count of them. */
function imagining<Position, Branch>(
  games: number,
  start: Position,
  imagination: Imagination<Position, Branch>,
  options: Partial<SearchOptions> = {},
): Search {
  let search: Search | null = null;
  search = startSearch(start, imagination, {
    thinkingMs: games,
    now: () => search?.imagined() ?? 0,
    rng: createRng('search'),
    exploration: Math.SQRT2,
    ...options,
  });
  expect(search.step(Infinity)).toBe(true);
  return search;
}

/** The names of the branches looked at most, from the root down. */
function choicesOf(root: Place): (number | null)[] {
  const names: (number | null)[] = [];
  for (let place = lookedAtMost(root); place !== null; place = lookedAtMost(place)) names.push(place.name);
  return names;
}

describe('what the search chooses', () => {
  it('is the choice that wins most often', () => {
    const chances = [0.2, 0.5, 0.8, 0.4];
    const game = toy(1, 4, ([choice = 0], rng) => (rng.nextFloat() < (chances[choice] ?? 0) ? 1 : 0));
    const { root } = imagining(500, [], game);
    expect(lookedAtMost(root)?.name).toBe(2);
  });

  it('is the choice with the best follow-up, though the other is better on average', () => {
    // After 0 it does not matter what comes; after 1 one follow-up wins and the others lose.
    const game = toy(2, 3, ([first, second]) => (first === 0 ? 0.6 : first === 1 && second === 2 ? 1 : 0));
    const { root } = imagining(500, [], game);
    expect(choicesOf(root)).toEqual([1, 2]);
  });

  it('holds where a branch is not there in every imagined game', () => {
    let there = 0;
    const sure = toy(2, 3, ([first, second]) => (first === 2 && second === 1 ? 1 : 0.3));
    const game: Imagination<Choices, number> = {
      ...sure,
      weigh: (choices) => (choices.length === 1 && there++ % 2 === 0 ? [0, 2] : sure.weigh(choices)),
    };
    const { root } = imagining(600, [], game);
    expect(choicesOf(root)).toEqual([2, 1]);
  });

  it('is nothing before anything was imagined', () => {
    const { root, imagined } = imagining(0, [], toy(1, 3, () => 1));
    expect(imagined()).toBe(0);
    expect(lookedAtMost(root)).toBeNull();
  });
});

describe('the tree', () => {
  it('tries every branch once, in order, before any twice', () => {
    const { root } = imagining(5, [], toy(1, 5, ([choice = 0]) => choice / 5));
    expect(root.next.map(({ name, visits }) => [name, visits])).toEqual([[0, 1], [1, 1], [2, 1], [3, 1], [4, 1]]);
  });

  it('counts every imagined game at each place it came through', () => {
    const { root } = imagining(400, [], toy(3, 3, (choices, rng) => (rng.nextFloat() + (choices[0] ?? 0)) / 3));
    expect(root.visits).toBe(400);
    const check = ({ visits, total, next }: Place): void => {
      expect(total).toBeGreaterThanOrEqual(0);
      expect(total).toBeLessThanOrEqual(visits);
      if (next.length === 0) return;
      const further = next.reduce((sum, place) => sum + place.visits, 0);
      // The game that first reached a place stopped there; the root was there from the start.
      expect(further).toBe(visits - (next === root.next ? 0 : 1));
      next.forEach(check);
    };
    check(root);
  });

  it('is the same for the same dice, and another for others', () => {
    const game = (): Imagination<Choices, number> => toy(3, 4, (choices, rng) => (rng.nextFloat() + (choices[1] ?? 0)) / 4);
    const grown = (seed: string): string => JSON.stringify(imagining(300, [], game(), { rng: createRng(seed) }).root);
    expect(grown('a')).toBe(grown('a'));
    expect(grown('a')).not.toBe(grown('b'));
  });
});

describe('the time it thinks', () => {
  /** A clock moved by hand, and a game that takes 3 ms to imagine. */
  function slowGame(thinkingMs: number): { search: Search; clock: { ms: number } } {
    const clock = { ms: 1000 };
    const game = toy(2, 3, () => 0.5);
    const slow: Imagination<Choices, number> = {
      ...game,
      playOn: (choices, rng) => {
        clock.ms += 3;
        return game.playOn(choices, rng);
      },
    };
    const search = startSearch<Choices, number>([], slow, {
      thinkingMs,
      now: () => clock.ms,
      rng: createRng('clock'),
      exploration: Math.SQRT2,
    });
    return { search, clock };
  }

  it('ends no later than the game it was imagining when the time was up', () => {
    const { search, clock } = slowGame(100);
    expect(search.step(Infinity)).toBe(true);
    expect(clock.ms - 1000).toBeGreaterThanOrEqual(100);
    expect(clock.ms - 1000).toBeLessThan(103);
    expect(search.imagined()).toBe(34);
  });

  it('goes by in slices, each no longer than was asked for by more than one game', () => {
    const { search, clock } = slowGame(100);
    let slices = 0;
    for (let done = false; !done; slices++) {
      const before = clock.ms;
      done = search.step(12);
      expect(clock.ms - before).toBeLessThan(15);
    }
    expect(slices).toBe(9);
    expect(clock.ms - 1000).toBeLessThan(103);
  });

  it('counts what the page does between two slices', () => {
    const { search, clock } = slowGame(100);
    expect(search.step(12)).toBe(false);
    clock.ms += 1000;
    expect(search.step(12)).toBe(true);
    expect(search.imagined()).toBe(4);
  });

  it('is over at once when there is none', () => {
    const { search } = slowGame(0);
    expect(search.step(12)).toBe(true);
    expect(search.imagined()).toBe(0);
  });
});
