import type { ClientMessage, GameMessage, LobbyMessage, ServerMessage } from './messages.ts';

/** Every type of message a page sends. The type check fails when one is missing here. */
const LOBBY_TYPES: Readonly<Record<LobbyMessage['type'], true>> = { 'lobby.create': true };

const GAME_TYPES: Readonly<Record<GameMessage['type'], true>> = {
  'setup.requestJoin': true,
  'setup.updateRequest': true,
  'setup.withdraw': true,
  'setup.leave': true,
  'setup.setTools': true,
  'setup.updateSeat': true,
  'setup.setPlayerCount': true,
  'setup.setSeatControl': true,
  'setup.setThinkingTime': true,
  'setup.respondToJoin': true,
  'setup.removePlayer': true,
  'setup.setSeed': true,
  'setup.rename': true,
  'setup.setLifetime': true,
  'setup.setShuffleSeats': true,
  'setup.cancel': true,
  'setup.start': true,
  'gm.board': true,
  'gm.computerTools': true,
};

export function encodeMessage(message: ClientMessage | ServerMessage): string {
  return JSON.stringify(message);
}

/** Text that is no message of the kind that was expected. */
export class NotAMessage extends Error {
  override readonly name = 'NotAMessage';
}

/**
 * Reads what a page sent to a game. Anyone can send anything, and this checks
 * only that it is a message there is: what is in it is checked where it is used.
 */
export function decodeGameMessage(text: string): GameMessage {
  return decode<GameMessage>(text, GAME_TYPES);
}

export function decodeLobbyMessage(text: string): LobbyMessage {
  return decode<LobbyMessage>(text, LOBBY_TYPES);
}

/** Reads what the server sent, which a page trusts. */
export function decodeServerMessage(text: string): ServerMessage {
  return JSON.parse(text) as ServerMessage;
}

function decode<M extends ClientMessage>(text: string, types: Readonly<Record<M['type'], true>>): M {
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    throw new NotAMessage('not JSON');
  }
  const type = typeof value === 'object' && value !== null ? (value as { type?: unknown }).type : undefined;
  if (typeof type !== 'string' || !Object.hasOwn(types, type)) throw new NotAMessage('no such message');
  return value as M;
}
