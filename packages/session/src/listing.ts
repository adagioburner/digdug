import { type GameSummary, isFree, isPerson, type SetupState, type UserId } from '@digdug/protocol';

import type { GameListing } from './ports.ts';

/** A game's row for the game list. A cancelled game has none: cancelling takes it off the list (GDD §11.2). */
export function listingOf(setup: SetupState): GameListing | null {
  if (setup.phase === 'cancelled' || setup.phase === 'expired') return null;
  const members = setup.seats.flatMap(({ user }) => (user === null ? [] : [user]));
  return {
    id: setup.id,
    name: setup.name,
    gameMaster: setup.gameMaster,
    started: setup.phase === 'starting' || setup.phase === 'started',
    seatsTaken: setup.seats.filter(isPerson).length,
    seatsForPeople: setup.seats.filter((seat) => isPerson(seat) || isFree(seat)).length,
    createdAt: setup.createdAt,
    endsAt: setup.endsAt,
    members,
    asking: setup.requests.map(({ user }) => user),
  };
}

/**
 * The game list as one user sees it: every game they are in, and then the games
 * that wait for players, or for the answer to their request (GDD §11.3). The
 * newest comes first.
 */
export function gameListFor(user: UserId, listings: readonly GameListing[]): GameSummary[] {
  const rows = [...listings]
    .sort((a, b) => b.createdAt - a.createdAt)
    .map(({ id, name, gameMaster, started, seatsTaken, seatsForPeople, endsAt, members, asking }): GameSummary => {
      const [mine, asked] = [members.includes(user), asking.includes(user)];
      return { id, name, gameMaster: gameMaster.username, started, seatsTaken, seatsForPeople, endsAt, mine, asked };
    });
  const open = ({ mine, asked, started, seatsTaken, seatsForPeople }: GameSummary): boolean =>
    !mine && !started && (asked || seatsTaken < seatsForPeople);
  return [...rows.filter(({ mine }) => mine), ...rows.filter(open)];
}
