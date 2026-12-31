import type { PictureId, RockType } from '@digdug/config';
import type { Board } from '@digdug/core';

/*
 * What the one setup screen shows and what can be done on it, whether the game
 * is on this device (local.ts) or on the server (online/view.ts). The screen
 * draws this and nothing else, so the two cannot drift apart (GDD §11.2).
 */

/** One seat, or a request for one, as the person at this page sees it. */
export interface SeatView {
  /** Its own as long as the same player holds it. */
  readonly id: string;
  readonly holder: 'person' | 'computer' | 'free';
  /** What it is called: the name typed, or its place. */
  readonly called: string;
  /** Its name as it was typed. */
  readonly typed: string;
  /** Whose it is, for whoever cannot tell by the buttons. */
  readonly tag: string | null;
  readonly picture: PictureId | null;
  /** One for each starting tool, null while it is not chosen. Empty where there are none to show. */
  readonly tools: readonly (RockType | null)[];
  /** Seconds a computer thinks for a move, as typed. */
  readonly thinking: string;
  /** What this page may change of it. */
  readonly may: {
    /** Human or Computer. */
    readonly control: boolean;
    /** The name and the picture. */
    readonly person: boolean;
    readonly tools: boolean;
    readonly thinking: boolean;
    /** Take whoever holds it out of the game (Q65). */
    readonly remove: boolean;
  };
  /** The pictures it cannot have, each with the name of who has it (Q30). */
  readonly taken: ReadonlyMap<PictureId, string>;
}

export interface SetupView {
  readonly seed: string;
  /** The board itself where it has come from elsewhere, or null for this page to make it from the seed. */
  readonly board: Board | null;
  readonly shuffleSeats: boolean;
  readonly seats: readonly SeatView[];
  /** The fewest players there can be now. */
  readonly fewestPlayers: number;
  /** Whether this page may change the number of players, the board and "Shuffle seats". */
  readonly mayChangeGame: boolean;
  /** This person's own request to join, where they have no seat. */
  readonly request: SeatView | null;
}

export interface SetupChanges {
  readonly count: (players: number) => void;
  readonly shuffle: (on: boolean) => void;
  readonly seed: (seed: string) => void;
  readonly control: (seat: string, computer: boolean) => void;
  readonly name: (seat: string, name: string) => void;
  readonly picture: (seat: string, picture: PictureId) => void;
  readonly tool: (seat: string, place: number, rock: RockType) => void;
  readonly thinking: (seat: string, seconds: string) => void;
  readonly remove: (seat: string) => void;
}
