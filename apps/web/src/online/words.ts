import type { GameSummary, SetupSeat, SetupState, UserId } from '@digdug/protocol';
import { isFree, peopleChoosing, seatOf } from '@digdug/protocol';

import { listed } from '../game/words.ts';

/** What the online pages say of games and of what others do, in one place. What the server refuses, it says itself (packages/session). */

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

function counted(count: number, what: string): string {
  return `${count} ${what}${count === 1 ? '' : 's'}`;
}

/** "2 days and 5 hours left", and in its last day hours, and in its last hour minutes. */
export function timeLeft(endsAt: number, now: number): string {
  const left = Math.max(endsAt - now, MINUTE);
  const [days, hours] = [Math.floor(left / DAY), Math.floor((left % DAY) / HOUR)];
  if (days > 0) return `${counted(days, 'day')}${hours > 0 ? ` and ${counted(hours, 'hour')}` : ''} left`;
  return `${hours > 0 ? counted(hours, 'hour') : counted(Math.floor(left / MINUTE), 'minute')} left`;
}

/** The line under a game's name in the list. */
export function aboutGame({ gameMaster, started, seatsTaken, seatsForPeople, endsAt, mine, asked }: GameSummary, username: string, now: number): string {
  const whose = mine && gameMaster === username ? 'You are the game master' : `Game master: ${gameMaster}`;
  const seats = started ? 'started' : `${seatsTaken} of ${seatsForPeople} seats filled`;
  return [whose, ...(asked ? ['you have asked to join'] : []), seats, timeLeft(endsAt, now)].join(' · ');
}

/** The bar at the bottom while a game is set up: what it waits for. */
export function standing(setup: SetupState, user: UserId): string {
  const { gameMaster, seats, requests } = setup;
  const choosing = peopleChoosing(setup);
  const master = user === gameMaster.id;
  if (seatOf(setup, user) === undefined) {
    if (requests.some((request) => request.user === user)) return `Waiting for ${gameMaster.username} to answer.`;
    return seats.some(isFree) ? 'Pick a name and an excavator.' : 'No seat is free now. You can still ask.';
  }
  if (choosing.some((seat) => seat.user === user)) return `Choose your tools${master ? '' : ' for this board'}.`;
  if (choosing.length > 0) return `Still to choose tools: ${listed(choosing.map(({ name }) => name))}.`;
  if (!master) return `Everyone is ready. Waiting for ${gameMaster.username} to start.`;
  const free = seats.filter(isFree).length;
  return `Everyone is ready.${free === 0 ? '' : ` ${free === 1 ? 'A computer takes the free seat' : `Computers take the ${free} free seats`}.`}`;
}

/** What has happened to someone between two states of a game that they did not do themselves, or null. */
export function newsFor(user: UserId, before: SetupState | null, after: SetupState): string | null {
  if (before === null || after.phase !== 'setup') return null;
  if (before.stamp !== after.stamp) return 'The game was updated. Everyone chooses their tools again.';
  const [had, has] = [seatOf(before, user), seatOf(after, user)];
  if (had === undefined && has !== undefined) return `${after.gameMaster.username} accepted you. Choose your tools.`;
  if (user === after.gameMaster.id) {
    const asks = after.requests.filter((request) => !before.requests.some((old) => old.user === request.user));
    if (asks.length > 0) return `${listed(asks.map(({ name }) => name))} ${asks.length === 1 ? 'asks' : 'ask'} to join.`;
    const gone = before.seats.filter((seat) => seat.user !== null && seatOf(after, seat.user) === undefined);
    return gone.length > 0 ? `${listed(gone.map(({ name }: SetupSeat) => name))} ${gone.length === 1 ? 'is' : 'are'} out of the game.` : null;
  }
  const another = before.seed !== after.seed || before.seats.length !== after.seats.length;
  const lost = had !== undefined && had.tools.some((tool) => tool !== null) && has?.tools.every((tool) => tool === null);
  return another && lost ? 'The board has changed. Choose your tools again.' : null;
}

/** Why a game that is over before it began cannot be opened, or null. */
export function whyClosed({ phase, gameMaster }: SetupState, user: UserId): string | null {
  if (phase === 'cancelled') return gameMaster.id === user ? 'You cancelled this game.' : `${gameMaster.username} cancelled this game.`;
  return phase === 'expired' ? 'This game’s time ran out before it started.' : null;
}
