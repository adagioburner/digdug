/**
 * `@digdug/protocol`: what a page and the server say to each other, as plain
 * data (GDD §11.2 to §11.4). It knows nothing of sockets or storage.
 */
export * from './auth.ts';
export * from './setup.ts';
export * from './lobby.ts';
export * from './messages.ts';
export { stampOf } from './stamp.ts';
export { decodeGameMessage, decodeLobbyMessage, decodeServerMessage, encodeMessage, NotAMessage } from './wire.ts';
