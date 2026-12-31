import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { type Browser, openChannel, secondsBeforeTry } from './socket.ts';

/** A browser whose sockets a test opens and drops by hand. */
function byHand() {
  const sockets: { socket: WebSocket; sent: string[] }[] = [];
  const waits: { seconds: number; next: () => void }[] = [];
  const browser: Browser = {
    socket: () => {
      const sent: string[] = [];
      const socket = { readyState: 0, send: (text: string) => sent.push(text), close: () => {} } as unknown as WebSocket;
      sockets.push({ socket, sent });
      return socket;
    },
    afterSeconds: (seconds, next) => waits.push({ seconds, next }),
  };
  const last = () => sockets.at(-1) as (typeof sockets)[number];
  return {
    browser,
    sockets,
    waits,
    last,
    open: () => {
      Object.assign(last().socket, { readyState: 1 });
      last().socket.onopen?.({} as Event);
    },
    drop: () => {
      Object.assign(last().socket, { readyState: 3 });
      last().socket.onclose?.({} as CloseEvent);
    },
  };
}

describe('a socket that comes back by itself (GDD §11.4)', () => {
  it('tries again, waiting longer each time, and from the start once it was open', () => {
    const hand = byHand();
    const lost: boolean[] = [];
    let opened = 0;
    const channel = openChannel('/x', { onOpen: () => opened++, onMessage: () => {}, onLost: (was) => lost.push(was) }, hand.browser);
    expect(channel.send({ type: 'setup.leave' })).toBe(false);
    hand.drop();
    hand.waits.at(-1)?.next();
    hand.drop();
    hand.waits.at(-1)?.next();
    hand.open();
    expect(channel.send({ type: 'setup.leave' })).toBe(true);
    expect(hand.last().sent).toEqual(['{"type":"setup.leave"}']);
    hand.drop();
    expect(hand.waits.map(({ seconds }) => seconds)).toEqual([1, 2, 1]);
    expect([lost, opened]).toEqual([[false, false, true], 1]);
  });

  it('stays closed once it is closed', () => {
    const hand = byHand();
    const channel = openChannel('/x', { onOpen: () => {}, onMessage: () => {}, onLost: () => {} }, hand.browser);
    hand.drop();
    channel.close();
    hand.waits.at(-1)?.next();
    expect(hand.sockets).toHaveLength(1);
  });

  it('never waits longer than the most', () => {
    expect(secondsBeforeTry(50)).toBe(DEFAULT_CONFIG.engineering.online.reconnect_seconds.most);
  });
});
