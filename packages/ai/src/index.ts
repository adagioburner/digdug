/**
 * `@digdug/ai`: the computer player, a Monte Carlo tree search over
 * `@digdug/core` (GDD §11.7). docs/plans/PHASE_4.md says how it is put together.
 */
export { lookedAtMost, type Place, type SearchOptions } from './search.ts';
export { type BeforeTheGame, type ChoosingTools, startChoosingTools } from './tools.ts';
export { computerDice, startThinking, type Thinking } from './turn.ts';
export { type Numbers, type Version, versionOf } from './versions.ts';
