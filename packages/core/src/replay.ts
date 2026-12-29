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
 * The steps of the turns that have ended: where a turn that is started over goes
 * back to (Q51). Any market draws are in the last of them, so what comes next is
 * the same as if the turn had not been begun.
 */
export function endedTurns<S extends Pick<Step, 'action'>>(steps: readonly S[]): readonly S[] {
  return steps.slice(0, steps.map(({ action }) => action.type).lastIndexOf('endTurn') + 1);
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
