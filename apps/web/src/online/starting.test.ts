import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { type GameMessage, stampOf } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { clockByHand } from '../game/testing.ts';
import { awaited, helpStart } from './starting.ts';
import { ANN, CHOSEN, computer, seatFor, setupOf } from './testing.ts';

const board = generateBoard('digdug', 3, DEFAULT_CONFIG);
const STARTING = setupOf([seatFor(ANN, 0, CHOSEN), computer(1, 1), computer(2, 2)], { phase: 'starting' });

describe('the start of an online game, on the game master’s page (GDD §11.7, §11.8)', () => {
  it('sends the board first, with what it was made by', () => {
    const sent: GameMessage[] = [];
    expect(awaited(STARTING)).toBe('board');
    helpStart(STARTING, 'dice', clockByHand(), (message) => sent.push(message));
    expect(sent).toEqual([{ type: 'gm.board', stamp: stampOf(DEFAULT_CONFIG), seed: 'digdug', board }]);
  });

  it('then has the first computer without tools choose, for its thinking time', () => {
    const setup = { ...STARTING, board, seats: STARTING.seats.map((seat) => (seat.id === 'computer:1' ? { ...seat, tools: CHOSEN } : seat)) };
    const [clock, sent]: [ReturnType<typeof clockByHand>, GameMessage[]] = [clockByHand(), []];
    expect(awaited(setup)).toBe('computer:2');
    helpStart(setup, 'dice', clock, (message) => sent.push(message));
    while (sent.length === 0) expect(clock.goOn()).toBe(true);
    expect(clock.now() / 1000).toBeCloseTo(1, 0);
    expect(sent).toEqual([{ type: 'gm.computerTools', seat: 'computer:2', tools: [expect.any(String), expect.any(String)] }]);
  });

  it('sends nothing once it is stopped, and has nothing to do before Start', () => {
    const [clock, sent]: [ReturnType<typeof clockByHand>, GameMessage[]] = [clockByHand(), []];
    helpStart({ ...STARTING, board }, 'dice', clock, (message) => sent.push(message))();
    while (clock.goOn());
    expect(sent).toEqual([]);
    expect(awaited({ ...STARTING, phase: 'setup' })).toBeNull();
  });
});
