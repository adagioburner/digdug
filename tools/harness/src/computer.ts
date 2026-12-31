import { computerDice, type Place, type SearchOptions, startChoosingTools, startThinking, type Version, versionOf } from '@digdug/ai';
import { type Config, DEFAULT_CONFIG } from '@digdug/config';
import type { Seed } from '@digdug/core';

import { type SeatPlayer, standIn } from './play-game.ts';

/**
 * How long a computer thinks: in seconds, as in the game, which makes a result
 * depend on the machine; or in imagined games, which gives the same result
 * everywhere.
 */
export type ThinkingTime = { readonly seconds: number } | { readonly imagined: number };

/** What the computers of a game thought about. */
export interface Tally {
  /** How many games were imagined for each turn that was thought out, the first turn first. */
  readonly imagined: number[];
  /** Asked for what was weighed on each turn, by its number. */
  readonly onTurn?: (turn: number, root: Place) => void;
}

/** A computer player for the games of one seed. It chooses its own starting tools (Q33, part d). */
export function computer(version: Version, time: ThinkingTime, seed: Seed, config: Config, tally: Tally): SeatPlayer {
  const exploration = config.play.search_exploration_constant;
  return {
    tools: (before) => {
      const rng = computerDice(seed, 'tools', before.seat);
      return thinkFor(time, (clock) => startChoosingTools(before, version, { ...clock, rng, exploration })).tools();
    },
    play: (state) => {
      const rng = computerDice(seed, 'turn', state.turn.number);
      const thinking = thinkFor(time, (clock) => startThinking(state, version, { ...clock, rng, exploration }));
      tally.imagined.push(thinking.imagined());
      tally.onTurn?.(state.turn.number, thinking.root);
      return thinking.turn();
    },
  };
}

interface Thinker {
  readonly step: (sliceMs: number) => boolean;
  readonly imagined: () => number;
}

/** Starts to think and goes on until the time is up. Counted in imagined games, the clock is how many there have been. */
function thinkFor<T extends Thinker>(time: ThinkingTime, start: (clock: Pick<SearchOptions, 'thinkingMs' | 'now'>) => T): T {
  let thinker: T | null = null;
  thinker = start(
    'seconds' in time
      ? { thinkingMs: 1000 * time.seconds, now: () => performance.now() }
      : { thinkingMs: time.imagined, now: () => thinker?.imagined() ?? 0 },
  );
  thinker.step(Infinity);
  return thinker;
}

/**
 * Who a name on the command line stands for: `standins`, or the computer, as it
 * is or with other numbers, such as `nuggetsWeighed=5,roundsAhead=6`.
 */
export function playerNamed(name: string, time: ThinkingTime, seed: Seed, config: Config, tally: Tally): SeatPlayer {
  return name === 'standins' ? standIn(config) : computer(versionNamed(name, config), time, seed, config, tally);
}

function versionNamed(name: string, { play }: Config): Version {
  const version = versionOf(play);
  if (name === 'computer') return version;
  if (!isPlayer(name)) throw new RangeError(`there is no player “${name}”`);
  const changes = name.split(',').map((change) => change.split('=')).map(([number, value]) => [number, Number(value)]);
  return { ...version, numbers: { ...version.numbers, ...Object.fromEntries(changes) } };
}

/** Whether a name stands for a player. */
export function isPlayer(name: string): boolean {
  const { numbers } = versionOf(DEFAULT_CONFIG.play);
  if (name === 'standins' || name === 'computer') return true;
  return name.split(',').every((change) => {
    const [, number = ''] = /^(\w+)=[1-9]\d*$/.exec(change) ?? [];
    return Object.hasOwn(numbers, number);
  });
}
