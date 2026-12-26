import { generateBoard } from '@digdug/boardgen';
import { type Config, type RockType } from '@digdug/config';
import { rulesOf } from '@digdug/core';

import type { HotseatStart } from '../game/hotseat.ts';
import { type Draw, newMarketSeed } from '../random.ts';
import { type LocalSetup, nameInSetup, startingOrder, stillChoosing } from './local.ts';

/**
 * What a setup starts: the seats in their order, each with the name, the picture
 * and the tools chosen for it, the board of the seed, and a new seed for the
 * market, so that a board can be played again without knowing its market (Q59).
 */
export function startOf(setup: LocalSetup, config: Config, draw: Draw): HotseatStart {
  if (stillChoosing(setup).length > 0) throw new RangeError('every seat chooses its tools before the game starts');
  const order = startingOrder(setup, draw);
  return {
    seed: setup.seed,
    marketSeed: newMarketSeed(draw),
    seats: order.map(({ id, picture }) => ({ name: nameInSetup(setup, id), picture })),
    rules: rulesOf(config.game),
    board: generateBoard(setup.seed, order.length, config),
    tools: order.map(({ tools }) => tools as readonly RockType[]),
  };
}
