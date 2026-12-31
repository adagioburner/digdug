import type { Rng } from '@digdug/core';

/**
 * Monte Carlo tree search with the textbook's defaults (GDD §11.7): it plays
 * many games in its head and keeps count of how each choice turned out. What to
 * look at next is picked by UCT, and the choice looked at most is the one to
 * play. Nothing here knows what the game is: all it has to be told is in `Imagination`.
 *
 * The tree holds the computer's own decisions only. What the others do, and
 * what the dice bring, happens on the way from one to the next and is another
 * thing in every imagined game. So a place in the tree holds no position, and
 * each game is played again from the first one.
 */

/** The game as the search sees it. */
export interface Imagination<Position, Branch> {
  /**
   * All that the computer weighs at a position where it decides, with what is to
   * be tried first in front. Nothing where an imagined game ends.
   */
  readonly weigh: (position: Position) => readonly Branch[];
  /** The name of a branch: it is the same in every imagined game, though what comes of the branch is not. */
  readonly nameOf: (branch: Branch) => number;
  /** Plays a branch, and then all that happens until the computer decides again or the imagined game ends. */
  readonly follow: (position: Position, branch: Branch, rng: Rng) => Position;
  /** Plays an imagined game on to its end from where the tree stops. */
  readonly playOn: (position: Position, rng: Rng) => Position;
  /** What the end of an imagined game is worth to the computer, from 0 to 1. */
  readonly score: (position: Position) => number;
}

export interface SearchOptions {
  /** How long to think, by the clock `now` and from the start of the search. */
  readonly thinkingMs: number;
  /** The clock. It is read once for every imagined game. */
  readonly now: () => number;
  /** The computer's own dice, never the game's. */
  readonly rng: Rng;
  /** UCT's exploration constant. */
  readonly exploration: number;
}

/** A place in the tree: where the computer stands after the branches that lead there. */
export interface Place {
  /** The branch that leads here, or null at the root. */
  readonly name: number | null;
  /** How many imagined games came through here, and the sum of their scores. */
  readonly visits: number;
  readonly total: number;
  /** Where each branch tried from here leads, in the order they were tried. */
  readonly next: readonly Place[];
}

export interface Search {
  /** Imagines games for up to `sliceMs` more, and says whether the thinking time is up. */
  readonly step: (sliceMs: number) => boolean;
  /** How many games it has imagined. */
  readonly imagined: () => number;
  readonly root: Place;
}

interface Growing extends Place {
  visits: number;
  total: number;
  readonly next: Growing[];
}

export function startSearch<Position, Branch>(
  start: Position,
  imagination: Imagination<Position, Branch>,
  { thinkingMs, now, rng, exploration }: SearchOptions,
): Search {
  const { weigh, nameOf, follow, playOn, score } = imagination;
  const deadline = now() + thinkingMs;
  const root = placeAfter(null);
  // Every imagined game begins here, so this is worked out once.
  const first = weigh(start);

  const imagineOne = (): void => {
    let position = start;
    let branches = first;
    const path = [root];
    for (;;) {
      const place = path.at(-1) as Growing;
      const branch = choose(place, branches);
      if (branch === null) break;
      position = follow(position, branch, rng);
      const known = place.next.find(({ name }) => name === nameOf(branch));
      const reached = known ?? placeAfter(nameOf(branch));
      path.push(reached);
      if (known === undefined) {
        place.next.push(reached);
        break;
      }
      branches = weigh(position);
    }
    const worth = score(playOn(position, rng));
    for (const place of path) {
      place.visits++;
      place.total += worth;
    }
  };

  /** The first branch that was never tried from here, or else the best by UCT of those there are this time. */
  const choose = (place: Growing, branches: readonly Branch[]): Branch | null => {
    let best: Branch | null = null;
    let bestValue = -Infinity;
    for (const branch of branches) {
      const reached = place.next.find(({ name }) => name === nameOf(branch));
      if (reached === undefined) return branch;
      const value = reached.total / reached.visits + exploration * Math.sqrt(Math.log(place.visits) / reached.visits);
      if (value > bestValue) {
        bestValue = value;
        best = branch;
      }
    }
    return best;
  };

  return {
    root,
    imagined: () => root.visits,
    step: (sliceMs) => {
      let at = now();
      const until = Math.min(deadline, at + sliceMs);
      while (at < until) {
        imagineOne();
        at = now();
      }
      return at >= deadline;
    },
  };
}

function placeAfter(name: number | null): Growing {
  return { name, visits: 0, total: 0, next: [] };
}

/**
 * Where the branch looked at most leads. Of several looked at as often, the one
 * with the better scores, and then the one tried first. Null where none was tried.
 */
export function lookedAtMost({ next }: Place): Place | null {
  let best: Place | null = null;
  for (const place of next) {
    if (best === null || place.visits > best.visits || (place.visits === best.visits && place.total > best.total)) best = place;
  }
  return best;
}
