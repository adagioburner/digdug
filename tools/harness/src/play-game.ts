import { generateBoard } from '@digdug/boardgen';
import type { Config } from '@digdug/config';
import {
  applyAction,
  createGame,
  drawsNeeded,
  drawTools,
  type GameEvent,
  type GameSetup,
  type GameState,
  marketStream,
  rulesOf,
  type Seed,
  type Step,
} from '@digdug/core';

import { type StandIn, standInAction, standInStartingTools } from './standin.ts';

/** A step of a played game, with what happened in it and the game after it. */
export interface PlayedStep extends Step {
  readonly events: readonly GameEvent[];
  readonly state: GameState;
}

/** A whole game between stand-ins: what it started from, every step of it, and how it ended. */
export interface PlayedGame {
  readonly setup: GameSetup;
  readonly steps: readonly PlayedStep[];
  readonly end: GameState;
}

/**
 * Plays the game of a seed between stand-ins of one kind. Every action goes
 * through `applyAction`, so a stand-in that tried what the rules refuse would
 * stop the game with the reason.
 */
export function playStandInGame(seed: Seed, players: number, config: Config, kind: StandIn): PlayedGame {
  const rules = rulesOf(config.game);
  const board = generateBoard(seed, players, config);
  const draws = marketStream(seed);
  const setup: GameSetup = {
    rules,
    board,
    tools: standInStartingTools(board, players, config),
    market: drawTools(draws, rules, rules.market_size),
  };
  const steps: PlayedStep[] = [];
  let state = createGame(setup);
  while (state.result === null) {
    const action = standInAction(state, kind, config.engineering.standin);
    const drawn = drawTools(draws, rules, drawsNeeded(state, action));
    const outcome = applyAction(state, action, drawn);
    steps.push({ action, draws: drawn, ...outcome });
    state = outcome.state;
  }
  return { setup, steps, end: state };
}
