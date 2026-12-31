import { type Action, applyAction, createRng, type GameState, marketDraws, type Rng, type Seed } from '@digdug/core';

import { type Imagination, lookedAtMost, type Place, type SearchOptions, startSearch } from './search.ts';
import type { Version } from './versions.ts';
import { actionsOfBranch, type Branch, nameOf, pays } from './weigh.ts';

/** The computer thinking about the turn it is about to play. */
export interface Thinking {
  /** Thinks for up to `sliceMs` more, and says whether its time is up. */
  readonly step: (sliceMs: number) => boolean;
  /** How many games it has imagined. */
  readonly imagined: () => number;
  /** The turn it would play by what it has seen so far: legal actions in order, up to the end of the turn or of the game. */
  readonly turn: () => Action[];
  /** What it weighed, for whoever wants to look into its head. */
  readonly root: Place;
}

/**
 * Starts to think about the rest of the turn being played. Nothing in a turn is
 * left to chance, since the market's new tools come as it ends (Q51), so the computer
 * thinks once and then plays the turn out.
 */
export function startThinking(state: GameState, version: Version, options: SearchOptions): Thinking {
  if (state.result !== null) throw new RangeError('the game is over');
  const { step, imagined, root } = startSearch(state, imaginationOf(state, version), options);
  return { step, imagined, root, turn: () => turnBy(root, state, version) };
}

/**
 * The computer's dice for one turn of a game, by its number, or for the
 * starting tools of one seat. They come from the seed the game's market is drawn
 * from but are streams of their own, so they say nothing about what the market
 * will bring. A turn that is thought out again after a reload has the same dice.
 */
export function computerDice(seed: Seed, what: 'turn' | 'tools', which: number): Rng {
  return createRng(seed).fork('computer').fork(`${what}-${which}`);
}

/** The games the computer imagines from here: its own decisions, and between them the others' turns. */
function imaginationOf(start: GameState, { numbers, weigh, imagine, score }: Version): Imagination<GameState, Branch> {
  const seat = start.onTurn;
  const lastTurn = start.turn.number + numbers.roundsAhead * start.players.length;
  const isOver = ({ result, turn }: GameState): boolean => result !== null || turn.number > lastTurn;
  return {
    weigh: (state) => (isOver(state) ? [] : weigh(state, numbers)),
    nameOf,
    follow: (state, branch, rng) => {
      let next = playAll(state, actionsOfBranch(state, branch), rng);
      while (!isOver(next) && next.onTurn !== seat) next = playAll(next, imagine(next, rng, numbers), rng);
      return next;
    },
    playOn: (state, rng) => {
      let next = state;
      while (!isOver(next)) next = playAll(next, imagine(next, rng, numbers), rng);
      return next;
    },
    score: (state) => score(state, seat),
  };
}

/** Plays some of one turn in an imagined game, with market tools from the computer's own dice. */
export function playAll(state: GameState, actions: readonly Action[], rng: Rng): GameState {
  let next = state;
  for (const action of actions) {
    next = applyAction(next, action, marketDraws(rng, next, action)).state;
    if (next.result !== null) break;
  }
  return next;
}

/**
 * The turn the tree points to: from its root down, the branch that was looked at
 * most. Where the tree ends before the turn does, the turn goes on with the
 * cheapest nugget as long as one pays.
 */
function turnBy(root: Place, start: GameState, { numbers, weigh }: Version): Action[] {
  const turn: Action[] = [];
  let state = start;
  let place: Place | null = root;
  for (;;) {
    const branches = weigh(state, numbers);
    place = place && lookedAtMost(place);
    const branch = place === null ? cheapestThatPays(state, branches) : branches.find((each) => nameOf(each) === place?.name);
    if (branch === undefined || branch.kind === 'end') return [...turn, { type: 'endTurn' }];
    for (const action of actionsOfBranch(state, branch)) {
      turn.push(action);
      state = applyAction(state, action).state;
      if (state.result !== null) return turn;
    }
  }
}

function cheapestThatPays(state: GameState, branches: readonly Branch[]): Branch | undefined {
  return branches.find((branch) => branch.kind === 'collect' && pays(state, branch.way));
}
