/**
 * `@digdug/boardgen`: `generateBoard(seed, config)`, the board a game is played
 * on (GDD §2), and the report that measures boards against Andrei's aims for
 * them. docs/ARCHITECTURE.md says how a board is made.
 */
export { generateBoard, generateBoardWithAttempts, BoardGenerationFailed, gridOf } from './generate.ts';
export {
  type BoardMeasure,
  type Cluster,
  clusterAt,
  columnsOf,
  findClusters,
  measureBoard,
  reachesAcross,
  stepsToNearestNugget,
  type Totals,
  totals,
} from './measure.ts';
export {
  type Batch,
  batchSeed,
  type BoardReport,
  type Check,
  formatBoardReport,
  generateBatch,
  reportOnBatch,
} from './report.ts';
