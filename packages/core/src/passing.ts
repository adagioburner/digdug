import type { GameState } from './state.ts';

/** Whether ending the turn now would make it a pass: the player did nothing at all (Q37). */
export function endingIsAPass({ turn }: GameState): boolean {
  return turn.cleared.length === 0 && turn.bought === 0;
}

/** Whether ending the turn now would end the game: every player in a row has passed (Q12). */
export function passEndsTheGame(state: GameState): boolean {
  return endingIsAPass(state) && state.passesInARow + 1 >= state.players.length;
}

/** Whether the turn can be started over: something was done in it, and it did not end the game (Q51). */
export function canStartOver(state: GameState): boolean {
  return state.result === null && !endingIsAPass(state);
}
