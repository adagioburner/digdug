import { distance, type Grid, type HexId, hexesWithin, type Rng } from '@digdug/core';

/**
 * Hexes scattered at a distance from each other, as nuggets are and as the
 * hexes that clusters start from.
 *
 * Every hex is tried once, in shuffled order. It draws the distance it would
 * keep, and is taken if every hex already taken is at least that far away and
 * at least as far as that one's own distance. So no hex left out could still be
 * added. A stray, which each hex has `strayChance` of being, is taken whatever
 * is near it.
 */
export function scatter(
  grid: Grid,
  hexes: readonly HexId[],
  spacing: number,
  strayChance: number,
  rng: Rng,
): HexId[] {
  /** The hexes taken, each with the distance it keeps. */
  const taken = new Map<HexId, number>();
  const nearby = Math.ceil(spacing) - 1;

  for (const hex of rng.shuffle(hexes)) {
    // Every hex makes both draws, whichever way it goes, so that one hex's
    // outcome cannot shift the draws of the next.
    const stray = rng.nextFloat() < strayChance;
    const keeps = drawBetween(spacing, rng);
    const hasRoom = hexesWithin(grid, hex, nearby).every((other) => {
      const othersKeep = taken.get(other);
      return othersKeep === undefined || distance(grid, hex, other) >= Math.max(keeps, othersKeep);
    });
    if (stray) taken.set(hex, 1);
    else if (hasRoom) taken.set(hex, keeps);
  }
  return [...taken.keys()];
}

/**
 * A whole number next to `value`: the one below or the one above, each as
 * likely as `value` is near to it, so that the average is `value` itself.
 */
function drawBetween(value: number, rng: Rng): number {
  const below = Math.floor(value);
  return rng.nextFloat() < value - below ? below + 1 : below;
}
