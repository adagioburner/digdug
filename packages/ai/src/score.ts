import type { GameState, Seat } from '@digdug/core';

/**
 * What the end of an imagined game is worth to a seat, from 0 to 1 (Q33, part c).
 *
 * A game that ended is won, shared or lost, by however much, and a shared win is
 * worth its share: among all of four players, no more than the chance each had of
 * winning when they sat down. Worth a half, it had computers pass at once and share
 * a game in which nobody had dug (docs/plans/PHASE_4.md §3g). A game that was cut
 * short is judged by the lead: the seat's money less the richest other
 * player's, by AdventureGame's formula, which is Andrei's. Level is a half, and
 * each coin more counts for less than the one before.
 */
export function score({ players, result }: GameState, seat: Seat): number {
  if (result !== null) {
    if (!result.winners.includes(seat)) return 0;
    return 1 / result.winners.length;
  }
  const own = players[seat]?.money ?? 0;
  const lead = own - Math.max(...players.filter((_, other) => other !== seat).map(({ money }) => money));
  return (lead / (Math.abs(lead) + 1) + 1) / 2;
}
