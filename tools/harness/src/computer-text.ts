import { type Place, versionOf } from '@digdug/ai';
import type { Config } from '@digdug/config';
import type { Seed } from '@digdug/core';

import { computer, type Tally, type ThinkingTime } from './computer.ts';
import { gameToText, placeOf } from './game-text.ts';
import { playGame, type SeatPlayer } from './play-game.ts';

/**
 * A whole game between computers in words, and before each turn what the
 * computer weighed as it began: how often it looked at each choice, and what the games it
 * imagined from there were worth to it, from 0 to 1. For looking at a move
 * that seems odd.
 */
export function computerGameToText(seed: Seed, players: number, time: ThinkingTime, config: Config): string {
  const roots = new Map<number, Place>();
  const tally: Tally = { imagined: [], onTurn: (turn, root) => roots.set(turn, root) };
  const seat: SeatPlayer = computer(versionOf(config.play), time, seed, config, tally);
  const game = playGame(seed, new Array<SeatPlayer>(players).fill(seat), config);
  const { board } = game.setup;
  const notes = new Map(Array.from(roots, ([turn, root]) => [turn, `weighs ${root.next.map((place) => weighed(place, (hex) => placeOf(board, hex))).join(', ')}`]));
  return gameToText(game, seed, { players: 'computers', notes });
}

/** Branches are named by their nugget, and by numbers below 0 where there is none (weigh.ts). */
function weighed({ name, visits, total }: Place, placeOfHex: (hex: number) => string): string {
  const what = name === null || name === -2 ? 'ending the turn' : name === -1 ? 'a step nearer' : `the nugget at ${placeOfHex(name)}`;
  return `${what} ${visits}x at ${(total / visits).toFixed(2)}`;
}
