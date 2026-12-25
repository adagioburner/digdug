import { describe, expect, it } from 'vitest';

import { createRng, type Rng } from './rng.ts';

/** The next `count` results of one accessor. */
function draw<T>(count: number, next: () => T): T[] {
  return Array.from({ length: count }, next);
}

describe('createRng', () => {
  it('gives the same stream for the same seed', () => {
    const stream = (): number[] => draw(20, createRng('digdug').nextUint32);
    expect(stream()).toEqual(stream());
  });

  it('gives another stream for another seed', () => {
    expect(draw(20, createRng('digdug').nextUint32)).not.toEqual(draw(20, createRng('digdug ').nextUint32));
  });

  it('keeps nextFloat from 0 up to 1', () => {
    for (const value of draw(1000, createRng('floats').nextFloat)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('keeps nextInt to whole numbers below its bound, reaching each', () => {
    const rng = createRng('ints');
    expect([...new Set(draw(1000, () => rng.nextInt(7)))].sort()).toEqual([0, 1, 2, 3, 4, 5, 6]);
  });

  it('refuses a nextInt bound that is not a whole number above 0', () => {
    const rng = createRng('ints');
    for (const bound of [0, -1, 2.5, Number.NaN]) expect(() => rng.nextInt(bound)).toThrow(RangeError);
  });

  it('reaches both ends with nextIntInclusive', () => {
    const rng = createRng('inclusive');
    expect([...new Set(draw(1000, () => rng.nextIntInclusive(3, 5)))].sort()).toEqual([3, 4, 5]);
    expect(rng.nextIntInclusive(4, 4)).toBe(4);
    expect(() => rng.nextIntInclusive(5, 4)).toThrow(RangeError);
  });

  it('refuses to pick from nothing', () => {
    expect(() => createRng('pick').pick([])).toThrow(RangeError);
  });

  it('honours the weights of weightedPick', () => {
    const rng = createRng('weights');
    const picks = draw(10_000, () => rng.weightedPick(['never', 'one', 'three'], [0, 1, 3]));
    const share = (item: string): number => picks.filter((pick) => pick === item).length / picks.length;
    expect(share('never')).toBe(0);
    // The seed fixes the outcome; the band only says the weights count.
    expect(share('three')).toBeGreaterThan(0.72);
    expect(share('three')).toBeLessThan(0.78);
  });

  it('refuses weights it cannot honour', () => {
    const rng = createRng('weights');
    expect(() => rng.weightedPick([], [])).toThrow(RangeError);
    expect(() => rng.weightedPick(['a', 'b'], [1])).toThrow(RangeError);
    for (const weights of [[0, 0], [-1, 2], [Number.NaN, 2], [Number.POSITIVE_INFINITY, 2]]) {
      expect(() => rng.weightedPick(['a', 'b'], weights)).toThrow(RangeError);
    }
  });

  it('shuffles into a new order and leaves its input alone', () => {
    const input = Object.freeze(draw(50, ((n) => () => n++)(0)));
    const shuffled = createRng('shuffle').shuffle(input);
    expect(shuffled).not.toEqual(input);
    expect([...shuffled].sort((x, y) => x - y)).toEqual(input);
  });

  it('forks a repeatable stream of its own, and does not move', () => {
    const forked = (label: string): number => createRng('base').fork(label).nextUint32();
    expect(forked('market')).toBe(forked('market'));
    expect(forked('market')).not.toBe(forked('board'));
    expect(forked('market')).not.toBe(createRng('base').nextUint32());

    const parent = createRng('base');
    parent.fork('market');
    expect(parent.nextUint32()).toBe(createRng('base').nextUint32());
  });

  it('matches the committed stream (golden/README.md before updating it)', async () => {
    const rng: Rng = createRng('digdug');
    const lines = [
      '# createRng("digdug"): 16 draws from each accessor, one after the other.',
      ...draw(16, rng.nextUint32).map((value, i) => `uint32[${i}] ${value}`),
      ...draw(16, rng.nextFloat).map((value, i) => `float[${i}] ${value.toFixed(12)}`),
      ...draw(16, () => rng.nextInt(100)).map((value, i) => `int(100)[${i}] ${value}`),
      ...draw(16, () => rng.nextIntInclusive(1, 6)).map((value, i) => `1..6[${i}] ${value}`),
      `shuffle(0..9) ${rng.shuffle([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]).join(' ')}`,
      `fork("market").uint32 ${rng.fork('market').nextUint32()}`,
    ];
    await expect(`${lines.join('\n')}\n`).toMatchFileSnapshot('../../../golden/rng/sfc32-seed-digdug.txt');
  });
});
