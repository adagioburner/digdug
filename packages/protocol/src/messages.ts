import type { PictureId, RockType } from '@digdug/config';
import type { Board } from '@digdug/core';

import type { UserId } from './auth.ts';
import type { GameSummary } from './lobby.ts';
import type { ChosenTools, GameId, SetupState, StartedGame } from './setup.ts';

/** A new game as the page that creates it has it (GDD §11.2). */
export interface NewGame {
  readonly name: string;
  readonly seed: string;
  readonly days: number;
  readonly shuffleSeats: boolean;
  /** Seat 1, the sender's. */
  readonly gameMaster: { readonly name: string; readonly picture: PictureId; readonly tools: ChosenTools };
  /** The seats after it, in order: a computer's, or null for one kept for a person. */
  readonly others: readonly ({ readonly name: string; readonly picture: PictureId; readonly thinkingSeconds: number } | null)[];
}

/** From a page that has the game list open. */
export type LobbyMessage = { readonly type: 'lobby.create'; readonly game: NewGame };

/**
 * From a page that has a game open. The server knows which game, and who sends
 * it. Those from `setup.setPlayerCount` on are the game master's alone, but for
 * `setup.updateSeat`, which is for one's own seat or a computer's.
 */
export type GameMessage =
  /** Asking again while a request waits changes it. */
  | { readonly type: 'setup.requestJoin'; readonly name: string; readonly picture: PictureId }
  /** Changes a request that still waits, and is refused once it was answered: an edit that crosses a "no" does not ask again. */
  | { readonly type: 'setup.updateRequest'; readonly name: string; readonly picture: PictureId }
  | { readonly type: 'setup.withdraw' }
  | { readonly type: 'setup.leave' }
  /** The board they were chosen for goes with them, so that tools never land on another one (Q66). */
  | { readonly type: 'setup.setTools'; readonly seed: string; readonly players: number; readonly tools: ChosenTools }
  | { readonly type: 'setup.updateSeat'; readonly seat: string; readonly name: string; readonly picture: PictureId }
  | { readonly type: 'setup.setPlayerCount'; readonly count: number }
  | { readonly type: 'setup.setSeatControl'; readonly seat: string; readonly computer: boolean }
  | { readonly type: 'setup.setThinkingTime'; readonly seat: string; readonly seconds: number }
  | { readonly type: 'setup.respondToJoin'; readonly user: UserId; readonly accept: boolean }
  /** Takes someone who was accepted out of their seat (Q65). */
  | { readonly type: 'setup.removePlayer'; readonly user: UserId }
  | { readonly type: 'setup.setSeed'; readonly seed: string }
  | { readonly type: 'setup.rename'; readonly name: string }
  | { readonly type: 'setup.setLifetime'; readonly days: number }
  | { readonly type: 'setup.setShuffleSeats'; readonly on: boolean }
  | { readonly type: 'setup.cancel' }
  | { readonly type: 'setup.start' }
  /** The finished board, made on the game master's page, with the stamp of what made it (GDD §11.8). */
  | { readonly type: 'gm.board'; readonly stamp: string; readonly seed: string; readonly board: Board }
  /** The tools a computer chose on the game master's page (GDD §11.7). */
  | { readonly type: 'gm.computerTools'; readonly seat: string; readonly tools: readonly RockType[] };

export type ClientMessage = LobbyMessage | GameMessage;

export type ServerMessage =
  /** The whole list, on connecting and whenever it changes. */
  | { readonly type: 'lobby.games'; readonly games: readonly GameSummary[] }
  | { readonly type: 'lobby.created'; readonly id: GameId }
  /** On connecting and whenever it changes. */
  | { readonly type: 'setup.state'; readonly setup: SetupState }
  /** To the person who was declined, who may ask again. */
  | { readonly type: 'setup.declined' }
  /** To the person the game master took out of their seat, who may ask again (Q65). */
  | { readonly type: 'setup.removed' }
  /** To everyone in the game, once it has started. */
  | { readonly type: 'game.state'; readonly game: StartedGame }
  | { readonly type: 'error'; readonly code: RefusalCode; readonly message: string };

/** Why the server did not do what it was asked. A sentence for the person comes with it. */
export type RefusalCode =
  | 'not_game_master'
  | 'not_your_seat'
  /** Someone else changed it first. */
  | 'seat_changed'
  | 'request_answered'
  | 'board_changed'
  | 'picture_taken'
  | 'game_full'
  /** The page was loaded before an update. */
  | 'out_of_date'
  | 'game_not_found'
  | 'game_removed'
  | 'invalid';
