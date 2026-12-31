import { generateBoard } from '@digdug/boardgen';
import type { Config, RockType } from '@digdug/config';
import { rulesOf } from '@digdug/core';

import type { SeatInfo } from '../game/source.ts';
import { type Draw, newMarketSeed } from '../random.ts';
import type { UnfinishedStart } from './choosing.ts';
import { limitsOf, type LocalSeat, type LocalSetup, nameInSetup, startingOrder, stillChoosing, thinkingSeconds, withoutThinkingTime } from './local.ts';

/**
 * What a setup starts: the seats in their order, each with the name, the picture
 * and the tools chosen for it, the board of the seed, and a new seed for the
 * market, so that a board can be played again without knowing its market (Q59).
 * A computer has a thinking time and no tools yet (choosing.ts).
 */
export function startOf(setup: LocalSetup, config: Config, draw: Draw): UnfinishedStart {
  const limits = limitsOf(config);
  if (stillChoosing(setup).length > 0) throw new RangeError('everyone chooses their tools before the game starts');
  if (withoutThinkingTime(setup, limits).length > 0) throw new RangeError('a computer has no thinking time it can keep to');
  const infoOf = (seat: LocalSeat): SeatInfo => {
    const seconds = seat.computer ? thinkingSeconds(seat, limits) : null;
    return { name: nameInSetup(setup, seat.id), picture: seat.picture, ...(seconds !== null && { thinkingSeconds: seconds }) };
  };
  const order = startingOrder(setup, draw);
  return {
    seed: setup.seed,
    marketSeed: newMarketSeed(draw),
    seats: order.map(infoOf),
    rules: rulesOf(config.game),
    board: generateBoard(setup.seed, order.length, config),
    tools: order.map(({ computer, tools }) => (computer ? null : (tools as readonly RockType[]))),
  };
}
