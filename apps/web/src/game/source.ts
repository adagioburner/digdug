import type { Action, GameEvent, GameState, Seat, Seed, Step } from '@digdug/core';

import type { PictureId } from '../art/excavators.tsx';

/** Who sits in a seat, as the others see them. The engine knows none of it. */
export interface SeatInfo {
  readonly name: string;
  readonly picture: PictureId;
  /** How long the computer in this seat thinks for a move. A person's seat has none. */
  readonly thinkingSeconds?: number;
}

/** An action that was played, what happened in it, and the game after it. */
export interface PlayedStep extends Step {
  readonly events: readonly GameEvent[];
  readonly state: GameState;
}

/** A game so far. It is never changed, only replaced by the next one. A turn that was started over leaves nothing in it. */
export interface GameView {
  /** The game before its first turn. */
  readonly start: GameState;
  readonly steps: readonly PlayedStep[];
  /** The game as it stands. */
  readonly state: GameState;
}

/**
 * What the play screen plays: on one device the engine in the page
 * (hotseat.ts), and from phase 6 a game the server holds. The screen shows
 * `view()` and sends what a player does to `act`, and never plays a rule itself.
 */
export interface PlaySource {
  /** The board's seed. */
  readonly seed: Seed;
  /** The seed the market is drawn from, or null where the server draws it. */
  readonly marketSeed: Seed | null;
  /** In turn order. */
  readonly seats: readonly SeatInfo[];
  /** The seats of the people at this page. While another is on turn, the screen only shows the game. */
  readonly localSeats: ReadonlySet<Seat>;
  /** The game so far: the same object until something is played. */
  readonly view: () => GameView;
  /** Plays an action of the player on turn. It throws `IllegalAction` if the rules refuse it. */
  readonly act: (action: Action) => void;
  /** Goes back to the start of the turn being played, as if nothing had been done in it (Q51). */
  readonly startOver: () => void;
  /** Calls `listener` after every change, until the function it returns is called. */
  readonly subscribe: (listener: () => void) => () => void;
}
