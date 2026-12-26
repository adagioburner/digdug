import type { RockType } from '@digdug/config';
import type { GameResult, GameState, Refusal, Seat } from '@digdug/core';

import type { SeatInfo } from './source.ts';
import type { Offer, RockCost, Sight } from './view.ts';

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

/** Why a rock cannot be dug, as a sentence. */
function whyNot(refusal: Refusal, { rock, tool }: Pick<RockCost, 'rock' | 'tool'>, seats: readonly SeatInfo[]): string {
  switch (refusal) {
    case 'the hex is not exposed':
      return 'Nothing beside it has been cleared yet.';
    case 'the hex does not touch what was cleared this turn':
      return 'It does not touch what you cleared this turn.';
    case 'nobody has a tool for this rock':
      return `Nobody has ${aTool(rock)}.`;
    case 'every tool for this rock was already used this turn':
      return `Every ${rock} tool has been used this turn.`;
    case 'too few coins for the fee':
      return tool === null ? 'You have too few coins.' : `${nameOf(seats, tool.owner)}'s tool would cost ${coins(tool.fee)}, more than you have.`;
    default:
      return `${capital(refusal)}.`;
  }
}

/** Whose tool a dig takes, and what that costs. */
function whoseTool({ owner, fee }: NonNullable<RockCost['tool']>, onTurn: Seat, seats: readonly SeatInfo[]): string {
  return owner === onTurn ? 'your own tool, free' : `${nameOf(seats, owner)}'s tool, ${coins(fee)}`;
}

/** What a tapped hex is, and what digging it would take or why it cannot be dug. */
export function aboutHex(sight: Sight, { onTurn }: GameState, seats: readonly SeatInfo[]): { readonly what: string; readonly more: string } {
  switch (sight.kind) {
    case 'empty':
      return { what: 'Empty', more: 'It has been cleared.' };
    case 'nugget':
      return { what: 'Gold nugget', more: `Clear a hex beside it to collect ${coins(sight.coins)}.` };
    case 'rock': {
      const { rock, tool, refusal } = sight;
      const more = refusal !== null ? whyNot(refusal, sight, seats) : tool === null ? '' : `${capital(whoseTool(tool, onTurn, seats))}.`;
      return { what: capital(rock), more };
    }
  }
}

/** The whole of what a rock costs now, for whoever taps its cell. */
export function aboutRock(cost: RockCost, { onTurn }: GameState, seats: readonly SeatInfo[]): { readonly what: string; readonly more: string } {
  const { rock, tool, refusal } = cost;
  const more = refusal !== null ? whyNot(refusal, cost, seats) : tool === null ? '' : `Digging it takes ${whoseTool(tool, onTurn, seats)}.`;
  return { what: capital(rock), more };
}

/** The few letters of a rock's cell: free, a number of coins, or a dash. */
export function costInShort({ tool, refusal }: RockCost): string {
  if (tool === null || refusal !== null) return '–';
  return tool.fee === 0 ? 'free' : coins(tool.fee);
}

/** What a market tool costs, or why it cannot be bought. */
export function aboutOffer({ rock, price, purchases, refusal }: Offer): { readonly what: string; readonly more: string } {
  const what = `${capital(rock)} tool`;
  if (refusal === 'too few coins for the price') return { what, more: `It costs ${coins(price)}, more than you have.` };
  if (refusal !== null) return { what, more: `${capital(refusal)}.` };
  const full = purchases.every(({ discard }) => discard !== null);
  return { what, more: full ? `${capital(coins(price))}. Your excavator is full: which tool goes?` : `${capital(coins(price))}.` };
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
