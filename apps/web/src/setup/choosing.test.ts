import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { rulesOf } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { clockByHand, seatsOf } from '../game/testing.ts';
import { chooseNext, finished, seatChoosing, type UnfinishedStart } from './choosing.ts';

const rules = rulesOf(DEFAULT_CONFIG.game);

/** Ann and Dan have chosen. Ben and Cat are computers, who think for 1 and 2 seconds. */
const START: UnfinishedStart = {
  seed: 'digdug',
  marketSeed: 'market',
  seats: seatsOf(4).map((seat, i) => ({ ...seat, ...((i === 1 || i === 2) && { thinkingSeconds: i }) })),
  rules,
  board: generateBoard('digdug', 4, DEFAULT_CONFIG),
  tools: [['sand', 'clay'], null, null, ['ice', 'ice']],
};

describe('the computers choosing their tools', () => {
  it('goes from one to the next in turn order, each for its own time, until the game can be made', () => {
    const clock = clockByHand();
    const [seats, seconds]: [number[], number[]] = [[], []];
    let start = START;
    while (finished(start) === null) {
      let next: UnfinishedStart | null = null;
      const began = clock.now();
      seats.push(seatChoosing(start));
      chooseNext(start, clock, (chosen) => (next = chosen));
      while (next === null) expect(clock.goOn()).toBe(true);
      seconds.push((clock.now() - began) / 1000);
      start = next;
    }
    expect(seats).toEqual([1, 2]);
    expect(seconds.map(Math.round)).toEqual([1, 2]);
    expect(start).toEqual({ ...START, tools: [START.tools[0], expect.any(Array), expect.any(Array), START.tools[3]] });
    for (const tools of finished(start)?.tools ?? []) {
      expect(tools).toHaveLength(rules.starting_tools);
      for (const rock of tools) expect(rules.rock_types).toContain(rock);
    }
  });

  it('is over with nothing chosen once it is stopped', () => {
    const clock = clockByHand();
    const chosen: UnfinishedStart[] = [];
    const stop = chooseNext(START, clock, (start) => chosen.push(start));
    clock.goOn();
    stop();
    while (clock.goOn());
    expect(chosen).toEqual([]);
  });

  it('is not there for people alone', () => {
    const tools = [['sand'], ['clay'], ['ice'], ['ice']] as const;
    expect(finished({ ...START, tools })).toEqual({ ...START, tools });
  });
});
