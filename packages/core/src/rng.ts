/**
 * Seeded random numbers.
 *
 * A board, and every market draw of a replayed game, comes from a seed. So
 * nothing in `packages/` may call `Math.random()` or read a clock (a test in
 * tools/harness scans for both), and anything random takes an `Rng` as an
 * argument.
 *
 * Infrastructure, not game design: sfc32, seeded from a string through the
 * xmur3 hash, the same generator as AdventureGame's. `golden/rng/` holds its
 * stream.
 */
export interface Rng {
  /** A raw 32-bit word. */
  nextUint32(): number;
  /** Uniform from 0 up to but not including 1. */
  nextFloat(): number;
  /** A whole number from 0 up to but not including `maxExclusive`. */
  nextInt(maxExclusive: number): number;
  /** A whole number from `min` to `max`, both included. */
  nextIntInclusive(min: number, max: number): number;
  /** One of the items, all equally likely. */
  pick<T>(items: readonly T[]): T;
  /** One of the items, each as likely as its weight is large. */
  weightedPick<T>(items: readonly T[], weights: readonly number[]): T;
  /** The items in random order, as a new array. */
  shuffle<T>(items: readonly T[]): T[];
  /**
   * A stream of its own for `label`, made from this one's seed. Taking it
   * leaves this stream as it was, so adding one moves nothing else.
   */
  fork(label: string): Rng;
}

/** A seed is a string, so people can read it out, type it and share it. */
export type Seed = string;

/** xmur3: four well-mixed 32-bit words out of a string. */
function hashSeed(seed: Seed): [number, number, number, number] {
  let h = 1779033703 ^ seed.length;
  const word = (): number => {
    for (let i = 0; i < seed.length; i++) {
      h = Math.imul(h ^ seed.charCodeAt(i), 3432918353);
      h = (h << 13) | (h >>> 19);
    }
    h = Math.imul(h ^ (h >>> 16), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return (h ^= h >>> 16) >>> 0;
  };
  return [word(), word(), word(), word()];
}

export function createRng(seed: Seed): Rng {
  let [a, b, c, d] = hashSeed(seed);

  // sfc32
  const nextUint32 = (): number => {
    const t = (a + b) | 0;
    a = b ^ (b >>> 9);
    b = (c + (c << 3)) | 0;
    c = (c << 21) | (c >>> 11);
    d = (d + 1) | 0;
    const word = (t + d) | 0;
    c = (c + word) | 0;
    return word >>> 0;
  };

  return rngOver(nextUint32, (label) => createRng(`${seed}::${label}`));
}

/**
 * The same draws over another source of 32-bit words. Online the server hands in
 * its secure one, which has no seed for a player to work out (GDD §11.4).
 */
export function rngOver(nextUint32: () => number, fork: (label: string) => Rng): Rng {
  const nextFloat = (): number => nextUint32() / 2 ** 32;

  const nextInt = (maxExclusive: number): number => {
    if (!Number.isInteger(maxExclusive) || maxExclusive <= 0) {
      throw new RangeError(`nextInt needs a whole number above 0, got ${maxExclusive}`);
    }
    return Math.floor(nextFloat() * maxExclusive);
  };

  return {
    nextUint32,
    nextFloat,
    nextInt,

    nextIntInclusive(min, max) {
      if (max < min) throw new RangeError(`nextIntInclusive: max ${max} is below min ${min}`);
      return min + nextInt(max - min + 1);
    },

    pick(items) {
      if (items.length === 0) throw new RangeError('pick from an empty array');
      return items[nextInt(items.length)] as (typeof items)[number];
    },

    weightedPick(items, weights) {
      if (items.length === 0) throw new RangeError('weightedPick from an empty array');
      if (items.length !== weights.length) throw new RangeError('weightedPick needs one weight for each item');
      let total = 0;
      for (const weight of weights) {
        if (!(weight >= 0 && Number.isFinite(weight))) {
          throw new RangeError(`weightedPick: a weight must be a number from 0 up, got ${weight}`);
        }
        total += weight;
      }
      if (total <= 0) throw new RangeError('weightedPick: every weight is 0');
      let left = nextFloat() * total;
      let last = 0;
      for (const [i, weight] of weights.entries()) {
        if (weight === 0) continue;
        last = i;
        left -= weight;
        if (left < 0) break;
      }
      return items[last] as (typeof items)[number];
    },

    shuffle(items) {
      // Fisher-Yates.
      const shuffled = items.slice();
      for (let i = shuffled.length - 1; i > 0; i--) {
        const j = nextInt(i + 1);
        const moved = shuffled[i] as (typeof shuffled)[number];
        shuffled[i] = shuffled[j] as (typeof shuffled)[number];
        shuffled[j] = moved;
      }
      return shuffled;
    },

    fork,
  };
}
