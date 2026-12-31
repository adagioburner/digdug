/**
 * `@digdug/core`: the game itself. It has the seeded random numbers that boards
 * and games are reproduced from, the hex grid and the board, and every rule of
 * GDD §3 to §7: the state of a game, what the player on turn may do, and what
 * it does. docs/ARCHITECTURE.md says how they fit together.
 */
export { createRng, type Rng, rngOver, type Seed } from './rng.ts';
export * from './hex.ts';
export * from './board.ts';
export * from './state.ts';
export * from './exposure.ts';
export * from './actions.ts';
export { legalActions, type PickedTool, playerOnTurn, type Refusal, toolForDig, type ToolsAtHand, toolsAtHand, whyIllegal } from './legal.ts';
export { canStartOver, endingIsAPass, passEndsTheGame } from './passing.ts';
export { applyAction, IllegalAction, type Outcome } from './apply.ts';
export { drawsNeeded, firstMarket, marketDraws, marketStream } from './market.ts';
export { endedTurns, replay, type Step } from './replay.ts';
export { positionToText } from './position.ts';
