import type { PictureId, RockType } from '@digdug/config';
import type { Board, GameState } from '@digdug/core';

import type { User, UserId } from './auth.ts';

/** A game's id, which is part of its address. */
export type GameId = string;

/** One for each starting tool, null while it is not chosen (Q35, Q53). */
export type ChosenTools = readonly (RockType | null)[];

/**
 * A seat of an online game that is being set up (GDD §11.2). It is one of three:
 * a person's, with their `user`; a computer's; or free, kept for someone who asks
 * to join, with no user, no name and no picture.
 */
export interface SetupSeat {
  /**
   * Named for who holds it and not for its place, since places move: a change
   * aimed at someone who has gone is refused, and never lands on the next holder.
   */
  readonly id: string;
  readonly user: UserId | null;
  readonly computer: boolean;
  readonly name: string;
  readonly picture: PictureId | null;
  /** Seconds a computer thinks for a move. */
  readonly thinkingSeconds: number;
  readonly tools: ChosenTools;
}

/** Someone asking to be let in. It holds no picture: two may ask for the same one (GDD §11.2, Q43). */
export interface JoinRequest {
  readonly user: UserId;
  readonly name: string;
  readonly picture: PictureId;
}

/**
 * `starting` is from the game master's Start until the board and the computers'
 * tools have come from their page (GDD §11.8). A game that ran out of time before
 * it started has `expired`.
 */
export type SetupPhase = 'setup' | 'starting' | 'started' | 'cancelled' | 'expired';

/** An online game as it is set up. Everyone at its page is sent the whole of it, whenever it changes. */
export interface SetupState {
  readonly id: GameId;
  readonly name: string;
  readonly gameMaster: User;
  /** Milliseconds since 1970, as every time here is. */
  readonly createdAt: number;
  /** Days from its creation that it lasts (GDD §11.4). */
  readonly days: number;
  readonly endsAt: number;
  /** When it was cancelled or ran out of time. */
  readonly closedAt: number | null;
  readonly phase: SetupPhase;
  /** In turn order. */
  readonly seats: readonly SetupSeat[];
  /** The number the next free or computer seat is named by. None is used twice. */
  readonly nextSeat: number;
  readonly requests: readonly JoinRequest[];
  readonly shuffleSeats: boolean;
  /** The board's. */
  readonly seed: string;
  /** What the server makes boards and plays games with (`stampOf`). */
  readonly stamp: string;
  /** The finished board, once the game master's page has sent it. */
  readonly board: Board | null;
}

/** A game as it began, as the server keeps it. Phase 6 plays on from here. */
export interface StartedGame {
  /** The shape of what is stored. */
  readonly format: 1;
  readonly start: GameState;
}

/** A free seat, kept for someone who asks to join. */
export function isFree({ user, computer }: SetupSeat): boolean {
  return user === null && !computer;
}

export function isPerson({ user }: SetupSeat): boolean {
  return user !== null;
}

export function seatOf({ seats }: Pick<SetupState, 'seats'>, user: UserId): SetupSeat | undefined {
  return seats.find((seat) => seat.user === user);
}

/** The people who still have a tool to choose. The game can start once there are none (Q53). */
export function peopleChoosing({ seats }: Pick<SetupState, 'seats'>): SetupSeat[] {
  return seats.filter((seat) => isPerson(seat) && seat.tools.includes(null));
}

/** The computer whose tools the game waits for: the first in turn order that has none (GDD §11.7). */
export function computerChoosing({ seats }: Pick<SetupState, 'seats'>): SetupSeat | undefined {
  return seats.find(({ computer, tools }) => computer && tools.includes(null));
}
