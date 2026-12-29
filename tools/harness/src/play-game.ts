import { generateBoard } from '@digdug/boardgen';
import type { BeforeTheGame } from '@digdug/ai';
import type { Config, RockType } from '@digdug/config';
import {
  type Action,
  applyAction,
  createGame,
  firstMarket,
  type GameEvent,
  type GameSetup,
  type GameState,
  marketDraws,
  marketStream,
  rulesOf,
  type Seed,
  type Step,
} from '@digdug/core';

import { standInAction, standInStartingTools } from './standin.ts';

/** A step of a played game, with what happened in it and the game after it. */
export interface PlayedStep extends Step {
  readonly events: readonly GameEvent[];
  readonly state: GameState;
}

/** A whole game: what it started from, every step of it, and how it ended. */
export interface PlayedGame {
  readonly setup: GameSetup;
  readonly steps: readonly PlayedStep[];
  readonly end: GameState;
}

/** Whoever plays a seat. */
export interface SeatPlayer {
  /** Its starting tools. It is asked in turn order, and sees what the seats before it chose. */
  readonly tools: (before: BeforeTheGame) => readonly RockType[];
  /** What it does next in its turn: one action, or several to be played in a row. */
  readonly play: (state: GameState) => readonly Action[];
}

/** A stand-in (standin.ts). */
export function standIn(config: Config): SeatPlayer {
  return {
    tools: ({ board, seat, chosen }) => standInStartingTools(board, chosen.length, config)[seat] as RockType[],
    play: (state) => [standInAction(state, config.engineering.standin)],
  };
}

/** Plays the game of a seed between stand-ins. */
export function playStandInGame(seed: Seed, players: number, config: Config): PlayedGame {
  return playGame(seed, new Array<SeatPlayer>(players).fill(standIn(config)), config);
}

/**
 * Plays the game of a seed between these players, in turn order. Every action
 * goes through `applyAction`, so one that tried what the rules refuse would stop
 * the game with the reason.
 */
export function playGame(seed: Seed, seats: readonly SeatPlayer[], config: Config): PlayedGame {
  const rules = rulesOf(config.game);
  const board = generateBoard(seed, seats.length, config);
  const draws = marketStream(seed);
  const chosen = seats.map((): readonly RockType[] | null => null);
  for (const [seat, { tools }] of seats.entries()) chosen[seat] = tools({ rules, board, seat, chosen });
  const setup: GameSetup = { rules, board, tools: chosen as (readonly RockType[])[], market: firstMarket(draws, rules) };
  const steps: PlayedStep[] = [];
  let state = createGame(setup);
  while (state.result === null) {
    for (const action of (seats[state.onTurn] as SeatPlayer).play(state)) {
      const drawn = marketDraws(draws, state, action);
      const outcome = applyAction(state, action, drawn);
      steps.push({ action, draws: drawn, ...outcome });
      state = outcome.state;
    }
  }
  return { setup, steps, end: state };
}
