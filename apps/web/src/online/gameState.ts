import type { PictureId, RockType } from '@digdug/config';
import type { ServerMessage, SetupSeat, SetupState, StartedGame, UserId } from '@digdug/protocol';

import { newsFor } from './words.ts';

/** What this page has sent of a seat and not yet seen come back. */
export interface Sent {
  readonly name?: string;
  readonly picture?: PictureId;
  readonly tools?: readonly (RockType | null)[];
}

/** By the seat's id, or `REQUEST` for a request to join. */
export type Ahead = Readonly<Record<string, Sent>>;

export const REQUEST = 'request';

/** What a page knows of one online game. The server's word replaces it whenever it comes. */
export interface GamePageState {
  readonly setup: SetupState | null;
  readonly game: StartedGame | null;
  /** Why there is no such game. */
  readonly gone: string | null;
  /** The last thing to tell the person, until they close it or something newer comes. */
  readonly notice: string | null;
  readonly ahead: Ahead;
}

export const NOTHING_YET: GamePageState = { setup: null, game: null, gone: null, notice: null, ahead: {} };

export function received(state: GamePageState, message: ServerMessage, user: UserId): GamePageState {
  switch (message.type) {
    case 'setup.state': {
      const { setup } = message;
      return { ...state, setup, notice: newsFor(user, state.setup, setup) ?? state.notice, ahead: stillAhead(state, setup, user) };
    }
    case 'game.state':
      return { ...state, game: message.game };
    case 'setup.declined':
      return { ...state, notice: 'The game master declined your request. You may ask again.' };
    case 'setup.removed':
      return { ...state, notice: 'The game master took you out of the game. You may ask to join again.' };
    case 'error':
      if (message.code === 'game_not_found' || message.code === 'game_removed') return { ...state, gone: message.message };
      return { ...state, notice: message.message, ahead: {} };
    case 'lobby.games':
    case 'lobby.created':
      return state;
  }
}

/** Notes what is on its way, so that two quick taps add up and nothing flickers back. */
export function sent(state: GamePageState, id: string, what: Sent): GamePageState {
  return { ...state, ahead: { ...state.ahead, [id]: { ...state.ahead[id], ...what } } };
}

/** What still has not come back: not what the server has now, nor what is about a seat or a board that is gone. */
function stillAhead({ setup: before, ahead }: GamePageState, after: SetupState, user: UserId): Ahead {
  const sameBoard = before?.seed === after.seed && before.seats.length === after.seats.length;
  const left: Record<string, Sent> = {};
  for (const [id, { name, picture, tools }] of Object.entries(ahead)) {
    const now = id === REQUEST ? after.requests.find((request) => request.user === user) : after.seats.find((seat) => seat.id === id);
    if (now === undefined) continue;
    const waiting: Sent = {
      ...(name !== undefined && name !== now.name && { name }),
      ...(picture !== undefined && picture !== now.picture && { picture }),
      ...(tools !== undefined && sameBoard && String(tools) !== String((now as SetupSeat).tools) && { tools }),
    };
    if (Object.keys(waiting).length > 0) left[id] = waiting;
  }
  return left;
}

/** The setup with what is on its way already in it. */
export function withAhead(setup: SetupState, ahead: Ahead, user: UserId): SetupState {
  return {
    ...setup,
    seats: setup.seats.map((seat) => ({ ...seat, ...ahead[seat.id] })),
    requests: setup.requests.map(({ user: by, name, picture }) => ({ user: by, name, picture, ...(by === user && ahead[REQUEST]) })),
  };
}
