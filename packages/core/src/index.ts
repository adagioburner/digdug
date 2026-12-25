/**
 * `@digdug/core`: the game itself. For now it is the seeded random number
 * generator that boards and games are reproduced from. The hex grid and the
 * board join it in phase 1 of docs/IMPLEMENTATION_PLAN.md, the rules engine in
 * phase 2.
 */
export { createRng, type Rng, type Seed } from './rng.ts';
