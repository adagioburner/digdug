/**
 * `@digdug/ai`: the computer player, a Monte Carlo tree search over
 * `@digdug/core` (GDD §11.7). docs/plans/PHASE_4.md says how it is put together.
 */
export { type Imagination, lookedAtMost, type Place, type Search, type SearchOptions, startSearch } from './search.ts';
export { actionsOf, type Source, stepNearer, type Way, waysToNuggets } from './ways.ts';
