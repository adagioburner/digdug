import type { RockType } from '@digdug/config';

import { createRng, type Rng, type Seed } from './rng.ts';
import type { Rules } from './state.ts';

/** The rocks of `count` tools drawn for the market, each by its weight (GDD §6, Q39). */
export function drawTools(rng: Rng, { rock_types, market_draw_weights }: Rules, count: number): RockType[] {
  const weights = rock_types.map((rock) => market_draw_weights[rock]);
  return Array.from({ length: count }, () => rng.weightedPick(rock_types, weights));
}

/** The random numbers that a game played from a seed draws its market with. */
export function marketStream(seed: Seed): Rng {
  return createRng(seed).fork('market');
}
