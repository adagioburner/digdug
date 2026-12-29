import { describe, expect, it } from 'vitest';

import { Hand } from './hand.ts';

/** A touch event at a time in seconds: which fingers it is about, of all that the browser says are down. */
const at = (seconds: number, changed: number[], down: number[]) => {
  const list = (ids: number[]) => ids.map((identifier) => ({ identifier }));
  return { timeStamp: seconds * 1000, changedTouches: list(changed), touches: list(down) };
};

const atWork = (hand: Hand, event: ReturnType<typeof at>): number[] => hand.atWork(event).map(({ identifier }) => identifier);

describe('Hand', () => {
  it('has the fingers that came down or moved a moment ago', () => {
    const hand = new Hand(0.5);
    hand.moved(at(1, [0], [0]));
    hand.moved(at(1.2, [1], [0, 1]));
    expect(atWork(hand, at(1.4, [1], [0, 1]))).toEqual([0, 1]);
    hand.moved(at(1.6, [1], [0, 1]));
    expect(atWork(hand, at(1.7, [1], [0, 1]))).toEqual([1]);
    hand.moved(at(1.8, [0], [0, 1]));
    expect(atWork(hand, at(1.8, [0], [0, 1]))).toEqual([0, 1]);
  });

  it('does not have a finger that the browser lists and never told of', () => {
    const hand = new Hand(0.5);
    hand.moved(at(1, [7], [3, 7]));
    expect(atWork(hand, at(1, [7], [3, 7]))).toEqual([7]);
  });

  it('forgets a finger that lifted, even while the browser still lists it', () => {
    const hand = new Hand(0.5);
    hand.moved(at(1, [0], [0]));
    hand.lifted(at(1.1, [0], [0]));
    expect(atWork(hand, at(1.1, [0], [0]))).toEqual([]);
  });
});
