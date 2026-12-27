import type { RockType } from '@digdug/config';
import type { GameResult, GameState, Seat } from '@digdug/core';

import type { SeatInfo } from './source.ts';

/** What the pages of a game say. The words are here and in journal.ts, apart from what draws them. */

export function coins(count: number): string {
  return `${count} ${count === 1 ? 'coin' : 'coins'}`;
}

/** The article a rock takes: "a sand tool", "an ice tool". */
export function aTool(rock: RockType): string {
  return `${/^[aeiou]/.test(rock) ? 'an' : 'a'} ${rock} tool`;
}

export function capital(words: string): string {
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/** Names one after another: "Ann", "Ann and Ben", "Ann, Ben and Cat". */
export function listed(words: readonly string[]): string {
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join('');
}

export function nameOf(seats: readonly SeatInfo[], seat: Seat): string {
  return seats[seat]?.name ?? `Seat ${seat + 1}`;
}

/** Who won, with what they have. */
export function whoWon({ winners }: GameResult, { players }: GameState, seats: readonly SeatInfo[]): string {
  const names = winners.map((seat) => nameOf(seats, seat));
  const most = coins(players[winners[0] ?? 0]?.money ?? 0);
  return names.length === 1 ? `${names[0]} wins with ${most}.` : `${listed(names)} share the win with ${most} each.`;
}

export function whyEnded({ reason }: GameResult): string {
  return reason === 'last nugget' ? 'The last nugget was collected.' : 'Every player passed in a row.';
}
