import { computerDice, startThinking, versionOf } from '@digdug/ai';
import { type Config, DEFAULT_CONFIG } from '@digdug/config';
import { type Action, canStartOver } from '@digdug/core';

import type { PageClock } from './clock.ts';
import type { HotseatGame } from './hotseat.ts';

/** Anything that thinks a slice at a time and says when its time is up. */
interface Thinker {
  readonly step: (sliceMs: number) => boolean;
}

/**
 * Thinks in slices and has the page drawn between them, so that it never
 * freezes, and calls `done` when the time is up. It returns the way to stop.
 */
export function thinkInSlices({ step }: Thinker, clock: PageClock, sliceMs: number, done: () => void): () => void {
  let stopped = false;
  const slice = (): void => {
    if (stopped) return;
    if (step(sliceMs)) done();
    else clock.afterDrawing(slice);
  };
  clock.afterDrawing(slice);
  return () => {
    stopped = true;
  };
}

/**
 * Plays the computer seats of a game on this device (GDD §11.7): whenever one is
 * on turn it thinks for its seat's time and then plays the whole turn out, one
 * step after another (Q63). It returns the way to stop.
 *
 * A page that was closed in the middle of a computer's turn finds a piece of that
 * turn in the kept game. The turn is started over and thought out again.
 */
export function playComputers(game: HotseatGame, clock: PageClock, { play, engineering }: Config = DEFAULT_CONFIG): () => void {
  const { slice_ms } = engineering.computer_page;
  const version = versionOf(play);
  let stopped = false;
  let busy = false;
  let stopThinking = (): void => {};

  const look = (): void => {
    const { state } = game.view();
    const seconds = game.seats[state.onTurn]?.thinkingSeconds;
    if (busy || seconds === undefined || state.result !== null) return;
    busy = true;
    if (canStartOver(state)) game.startOver();
    const thinking = startThinking(game.view().state, version, {
      thinkingMs: seconds * 1000,
      now: clock.now,
      rng: computerDice(game.start.marketSeed, 'turn', state.turn.number),
      exploration: play.search_exploration_constant,
    });
    stopThinking = thinkInSlices(thinking, clock, slice_ms, () => playOut(thinking.turn()));
  };

  const playOut = ([action, ...rest]: readonly Action[]): void => {
    if (stopped) return;
    if (action !== undefined) game.act(action);
    if (rest.length > 0) {
      clock.afterSeconds(play.computer_step_seconds, () => playOut(rest));
      return;
    }
    busy = false;
    look();
  };

  const stopListening = game.subscribe(look);
  look();
  return () => {
    stopped = true;
    stopThinking();
    stopListening();
  };
}
