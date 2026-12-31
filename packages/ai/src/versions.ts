import type { PlayConfig } from '@digdug/config';
import type { Action, GameState, Rng, Seat } from '@digdug/core';

import { imagine, type ImagineNumbers } from './imagine.ts';
import { score } from './score.ts';
import { type Branch, weigh, type WeighNumbers } from './weigh.ts';

export interface Numbers extends WeighNumbers, ImagineNumbers {
  /** How many more turns every player has in an imagined game before it is cut short. */
  readonly roundsAhead: number;
}

/**
 * One way for the computer to play: the three parts of Q33 and their numbers.
 * The harness plays one version against another, to tell whether a change made
 * the computer stronger.
 */
export interface Version {
  readonly numbers: Numbers;
  /** What it weighs at a point of its turn (part a). */
  readonly weigh: (state: GameState, numbers: Numbers) => readonly Branch[];
  /** What a player does next in the games it imagines (part b). */
  readonly imagine: (state: GameState, rng: Rng, numbers: Numbers) => readonly Action[];
  /** What the end of an imagined game is worth to it (part c). */
  readonly score: (state: GameState, seat: Seat) => number;
}

/** The computer of the game, as Andrei ruled on Q33, with its numbers from GDD §9. */
export function versionOf(play: PlayConfig): Version {
  return {
    numbers: {
      nuggetsWeighed: play.computer_nuggets_weighed,
      runDigsMax: play.computer_run_digs_max,
      imaginedChoices: play.computer_imagined_choices,
      roundsAhead: play.computer_rounds_ahead,
    },
    weigh,
    imagine,
    score,
  };
}
