import type { RockType } from '@digdug/config';

import type { Action, GameEvent } from './actions.ts';
import { applyAction, type Outcome } from './apply.ts';
import { createGame, type GameSetup } from './state.ts';

/** One action of a game, and the market draws it was played with. */
export interface Step {
  readonly action: Action;
  readonly draws: readonly RockType[];
}

/**
 * Plays a game again from its start and its steps. It needs no random numbers:
 * the draws are in the steps. It refuses what the rules refuse.
 */
export function replay(setup: GameSetup, steps: readonly Step[]): Outcome {
  let state = createGame(setup);
  const events: GameEvent[] = [];
  for (const { action, draws } of steps) {
    const outcome = applyAction(state, action, draws);
    state = outcome.state;
    events.push(...outcome.events);
  }
  return { state, events };
}
