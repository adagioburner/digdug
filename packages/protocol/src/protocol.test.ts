import { DEFAULT_CONFIG, withBoardgenKnobs, withGameValues } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { decodeGameMessage, decodeLobbyMessage, encodeMessage, type GameMessage, NotAMessage, stampOf } from './index.ts';

describe('messages as text', () => {
  it('come back as they were sent', () => {
    const message: GameMessage = { type: 'setup.setTools', seed: 'kodami', players: 2, tools: ['sand', null] };
    expect(decodeGameMessage(encodeMessage(message))).toEqual(message);
  });

  it.each(['', 'null', '7', '[]', '{}', '{"type":7}', '{"type":"setup.steal"}', '{"type":"toString"}', '{"type":"lobby.create"}'])(
    'are refused by a game where they are none of its own: %s',
    (text) => {
      expect(() => decodeGameMessage(text)).toThrow(NotAMessage);
    },
  );

  it('are refused by the game list where they are for a game', () => {
    expect(() => decodeLobbyMessage('{"type":"setup.start"}')).toThrow(NotAMessage);
  });
});

describe('stampOf', () => {
  const stamp = stampOf(DEFAULT_CONFIG);

  it('is the same for the same numbers, in whatever order their names stand', () => {
    const { game } = DEFAULT_CONFIG;
    const turned = Object.fromEntries(Object.entries(game).reverse()) as unknown as typeof game;
    expect(stampOf({ ...DEFAULT_CONFIG, game: turned })).toBe(stamp);
    expect(stamp).toMatch(/^[0-9a-f]{16}$/);
  });

  it('is another for another rule, another knob of the generator and another version of it', () => {
    const others = [
      withGameValues(DEFAULT_CONFIG, { starting_money: 51 }),
      withGameValues(DEFAULT_CONFIG, { rock_types: [...DEFAULT_CONFIG.game.rock_types].reverse() }),
      withBoardgenKnobs(DEFAULT_CONFIG, { layer_spread: 0.2 }),
      withBoardgenKnobs(DEFAULT_CONFIG, { version: DEFAULT_CONFIG.engineering.boardgen.version + 1 }),
    ].map(stampOf);
    expect(new Set([stamp, ...others]).size).toBe(5);
  });
});
