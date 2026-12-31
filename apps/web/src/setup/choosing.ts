import { computerDice, startChoosingTools, versionOf } from '@digdug/ai';
import { type Config, DEFAULT_CONFIG, type RockType } from '@digdug/config';

import type { PageClock } from '../game/clock.ts';
import { thinkInSlices } from '../game/computer.ts';
import type { HotseatStart } from '../game/hotseat.ts';

/** What a game starts from while computers still have their tools to choose: null for a seat that has none yet. */
export interface UnfinishedStart extends Omit<HotseatStart, 'tools'> {
  readonly tools: readonly (readonly RockType[] | null)[];
}

/** The start with every seat's tools, or null while one has none. */
export function finished({ tools, ...start }: UnfinishedStart): HotseatStart | null {
  return tools.every((each) => each !== null) ? { ...start, tools } : null;
}

/** The seat that chooses now: the first in turn order that has no tools. */
export function seatChoosing({ tools }: UnfinishedStart): number {
  return tools.indexOf(null);
}

/**
 * Has the computer on whom the game waits choose its tools, thinking as long as
 * for a move, and gives the start with them in it (GDD §11.7, Q33). It returns the way to stop.
 */
export function chooseNext(
  start: UnfinishedStart,
  clock: PageClock,
  onChosen: (start: UnfinishedStart) => void,
  { play, engineering }: Config = DEFAULT_CONFIG,
): () => void {
  const { rules, board, tools, seats, marketSeed } = start;
  const seat = seatChoosing(start);
  const choosing = startChoosingTools({ rules, board, seat, chosen: tools }, versionOf(play), {
    thinkingMs: (seats[seat]?.thinkingSeconds ?? 0) * 1000,
    now: clock.now,
    rng: computerDice(marketSeed, 'tools', seat),
    exploration: play.search_exploration_constant,
  });
  return thinkInSlices(choosing, clock, engineering.computer_page.slice_ms, () =>
    onChosen({ ...start, tools: tools.map((each, other) => (other === seat ? choosing.tools() : each)) }),
  );
}
