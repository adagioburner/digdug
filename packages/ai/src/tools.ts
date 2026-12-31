import type { RockType } from '@digdug/config';
import { type Board, createGame, firstMarket, type GameState, type Rules, type Seat } from '@digdug/core';

import { type Imagination, lookedAtMost, type SearchOptions, startSearch } from './search.ts';
import { playAll } from './turn.ts';
import type { Version } from './versions.ts';

/** The tools of a starting player: `starting_tools` of them, in the order of the rocks. */
type Tools = readonly RockType[];

/** A game that is about to begin, as the seat that chooses finds it. */
export interface BeforeTheGame {
  readonly rules: Rules;
  readonly board: Board;
  /** The seat that chooses. */
  readonly seat: Seat;
  /** What each seat starts with, in turn order, and null for one that has not chosen yet, this one included. */
  readonly chosen: readonly (Tools | null)[];
}

/** The computer thinking about its starting tools. */
export interface ChoosingTools {
  readonly step: (sliceMs: number) => boolean;
  readonly imagined: () => number;
  /** The tools it would take by what it has seen so far. */
  readonly tools: () => Tools;
}

/**
 * Starts to think about a computer seat's starting tools (Q33, part d). It chooses
 * them as it chooses a move: it imagines games with every set it could take, and takes
 * the one it looked at most. The market is drawn from its own dice, and so are the
 * tools of a seat that has not chosen yet.
 */
export function startChoosingTools(
  { rules, board, seat, chosen }: BeforeTheGame,
  { numbers, imagine, score }: Version,
  options: SearchOptions,
): ChoosingTools {
  const sets = setsOf(rules.rock_types, rules.starting_tools);
  const lastTurn = numbers.roundsAhead * chosen.length;
  // The one decision is made before there is a game, and null stands for that.
  const imagination: Imagination<GameState | null, number> = {
    weigh: (state) => (state === null ? [...sets.keys()] : []),
    nameOf: (set) => set,
    follow: (_, set, rng) =>
      createGame({
        rules,
        board,
        tools: chosen.map((tools, other) => (other === seat ? (sets[set] as Tools) : (tools ?? rng.pick(sets)))),
        market: firstMarket(rng, rules),
      }),
    playOn: (state, rng) => {
      let next = state as GameState;
      while (next.result === null && next.turn.number <= lastTurn) next = playAll(next, imagine(next, rng, numbers), rng);
      return next;
    },
    score: (state) => score(state as GameState, seat),
  };
  const { step, imagined, root } = startSearch(null, imagination, options);
  return { step, imagined, tools: () => sets[lookedAtMost(root)?.name ?? 0] as Tools };
}

/** Every set of so many tools, two for one rock included. */
function setsOf(rocks: readonly RockType[], count: number): Tools[] {
  if (count === 0) return [[]];
  return rocks.flatMap((rock, i) => setsOf(rocks.slice(i), count - 1).map((rest) => [rock, ...rest]));
}
