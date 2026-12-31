import type { RockType } from '@digdug/config';
import {
  type Action,
  applyAction,
  type Board,
  canStartOver,
  createGame,
  endedTurns,
  firstMarket,
  IllegalAction,
  marketDraws,
  marketStream,
  type Rules,
  type Seed,
  whyIllegal,
} from '@digdug/core';

import type { GameView, PlaySource, SeatInfo } from './source.ts';

/** All that a game on one device starts from. With its actions, it is the whole game. */
export interface HotseatStart {
  readonly seed: Seed;
  readonly marketSeed: Seed;
  /** In turn order. */
  readonly seats: readonly SeatInfo[];
  readonly rules: Rules;
  readonly board: Board;
  /** Each seat's starting tools. */
  readonly tools: readonly (readonly RockType[])[];
}

export interface HotseatGame extends PlaySource {
  readonly start: HotseatStart;
}

/**
 * A game on this device (GDD §11.6): the engine runs in the page, every person
 * plays here, and the market is drawn from the game's own seed. The same start
 * and the same actions always give the same game. What the computers do comes
 * through `act` like everything else (computer.ts).
 */
export function hotseatGame(start: HotseatStart): HotseatGame {
  const { seed, marketSeed, seats, rules, board, tools } = start;
  const draws = marketStream(marketSeed);
  const first = createGame({ rules, board, tools, market: firstMarket(draws, rules) });
  const listeners = new Set<() => void>();
  let view: GameView = { start: first, steps: [], state: first };
  const change = (next: GameView): void => {
    view = next;
    for (const listener of [...listeners]) listener();
  };

  const act = (action: Action): void => {
    const before = view.state;
    // Asked before anything is drawn: a refused action must leave the market's stream where it was.
    const refusal = whyIllegal(before, action);
    if (refusal !== null) throw new IllegalAction(refusal);
    const drawn = marketDraws(draws, before, action);
    const outcome = applyAction(before, action, drawn);
    change({ ...view, steps: [...view.steps, { action, draws: drawn, ...outcome }], state: outcome.state });
  };

  // The market is drawn from only as a turn ends, so its stream is still where this turn found it.
  const startOver = (): void => {
    if (!canStartOver(view.state)) throw new RangeError('there is nothing to start over');
    const steps = endedTurns(view.steps);
    change({ ...view, steps, state: steps.at(-1)?.state ?? view.start });
  };

  return {
    start,
    seed,
    marketSeed,
    seats,
    localSeats: new Set(seats.flatMap(({ thinkingSeconds }, seat) => (thinkingSeconds === undefined ? [seat] : []))),
    view: () => view,
    act,
    startOver,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
