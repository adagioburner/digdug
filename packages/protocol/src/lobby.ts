import type { GameId } from './setup.ts';

/** One row of the game list, as the user it is sent to sees it (GDD §11.3). */
export interface GameSummary {
  readonly id: GameId;
  readonly name: string;
  /** The game master's username. */
  readonly gameMaster: string;
  readonly started: boolean;
  /** Seats that people hold, the game master's included. */
  readonly seatsTaken: number;
  /** Seats for people: those they hold and the free ones. */
  readonly seatsForPeople: number;
  readonly endsAt: number;
  /** Whether this user has a seat in it, which puts it in "Your games". */
  readonly mine: boolean;
  /** Whether this user has asked to join and waits for the answer. */
  readonly asked: boolean;
}
