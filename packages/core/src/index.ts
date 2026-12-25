/**
 * `@digdug/core`: the game itself. So far it has the seeded random numbers that
 * boards and games are reproduced from, the hex grid and the board. The rules
 * engine joins them in phase 2 of docs/IMPLEMENTATION_PLAN.md.
 */
export { createRng, type Rng, type Seed } from './rng.ts';
export * from './hex.ts';
export * from './board.ts';
