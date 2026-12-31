import type { RockType } from '@digdug/config';
import {
  type Action,
  type Board,
  diggableHexes,
  distance,
  type GameState,
  type HexId,
  hexCount,
  isNugget,
  neighbours,
  playerOnTurn,
  type Tool,
} from '@digdug/core';

/**
 * How the player on turn can get at the nuggets. A turn can dig a quarter of
 * the board, but what a turn is for is nuggets, so the computer thinks in runs
 * of digs that end beside one.
 *
 * It is the inner loop of every imagined game, so what a run costs is worked
 * out here and not asked of the engine dig by dig. The engine stays the judge:
 * a test plays every run found on real positions, and holds that it is legal,
 * collects its nugget and costs what is said here.
 */

/** A tool that could make a dig this turn, and what using it costs. */
export interface Source {
  readonly cost: number;
  /** The market spot it has to be bought from first, or null for a tool in an excavator. */
  readonly spot: number | null;
  /** Its place in the player's own excavator, or null if it is not there. */
  readonly own: number | null;
}

/** A run of digs to a nugget, each touching the one before. */
export interface Way {
  readonly nugget: HexId;
  /** What is dug, in order. The last of them touches the nugget. */
  readonly hexes: readonly HexId[];
  /** What each dig is made with. */
  readonly sources: readonly Source[];
  /** All of it together: fees and prices, without what the nugget brings. */
  readonly cost: number;
}

/**
 * For every nugget the player on turn can collect with one run of at most
 * `digsMax` digs, the cheapest such run, and the shortest of those. The
 * cheapest nugget comes first, then the one with the shortest run, then the
 * lowest hex, so that the same position always gives the same list.
 *
 * Each dig takes the cheapest tool left for its rock: the player's own, then
 * the others' at the fee, then one from the market.
 */
export function waysToNuggets(state: GameState, digsMax: number): Way[] {
  const { board, empty } = state;
  const { money } = playerOnTurn(state);
  const { touching, kindAt } = groundOf(board);
  const sources = sourcesOf(state);
  const steps = stepsToANugget(state, digsMax);
  const canBuy = purchasesOpen(state);
  const best = new Map<HexId, Way>();

  const hexes: HexId[] = [];
  const chosen: Source[] = [];
  /** How many digs of the run so far are of each kind of rock. */
  const taken = new Array<number>(sources.length).fill(0);
  let bought = 0;
  let owned = 0;

  const go = (hex: HexId, costBefore: number): void => {
    const kind = kindAt[hex] as number;
    const nth = taken[kind] as number;
    const source = (sources[kind] as readonly Source[])[nth];
    if (source === undefined) return;
    const cost = costBefore + source.cost;
    if (cost > money) return;

    hexes.push(hex);
    chosen.push(source);
    taken[kind] = nth + 1;
    if (source.spot !== null) bought++;
    if (source.own !== null) owned++;

    if (steps[hex] === 1) {
      if (bought <= canBuy(owned)) {
        for (const nugget of touching[hex] as readonly HexId[]) {
          if (kindAt[nugget] !== NUGGET_KIND || empty[nugget]) continue;
          const known = best.get(nugget);
          if (known === undefined || cost < known.cost || (cost === known.cost && hexes.length < known.hexes.length)) {
            best.set(nugget, { nugget, hexes: hexes.slice(), sources: chosen.slice(), cost });
          }
        }
      }
    } else {
      const digsLeft = digsMax - hexes.length;
      for (const next of touching[hex] as readonly HexId[]) {
        if ((steps[next] as number) <= digsLeft && !hexes.includes(next)) go(next, cost);
      }
    }

    if (source.own !== null) owned--;
    if (source.spot !== null) bought--;
    taken[kind] = nth;
    chosen.pop();
    hexes.pop();
  };
  for (const hex of diggableHexes(state)) if ((steps[hex] as number) <= digsMax) go(hex, 0);

  return [...best.values()].sort((a, b) => a.cost - b.cost || a.hexes.length - b.hexes.length || a.nugget - b.nugget);
}

/**
 * What the player does to follow a way: the purchases first, then the digs. A
 * full excavator lets go of a tool the run does not dig with: one that was used
 * this turn if there is one, and of those the one with the least of its rock
 * left on the board.
 */
export function actionsOf(state: GameState, { hexes, sources }: Way): Action[] {
  const { tools } = playerOnTurn(state);
  const actions: Action[] = [];
  let room = state.rules.n_tools_max - tools.length;
  /** The places no tool may be got rid of from: the run's own tools, and those bought for it. */
  const kept = new Set(sources.flatMap(({ own }) => (own === null ? [] : [own])));
  for (const { spot } of sources) {
    if (spot === null) continue;
    if (room > 0) {
      actions.push({ type: 'buy', spot, discard: null });
      room--;
      continue;
    }
    const discard = leastUseful(state, tools, kept);
    kept.add(discard);
    actions.push({ type: 'buy', spot, discard });
  }
  for (const hex of hexes) actions.push({ type: 'dig', hex });
  return actions;
}

/**
 * The dig with a tool of the player's own that brings a nugget nearest without
 * collecting one: the hex, or null when there is no such dig. Of several as
 * near, the lowest hex.
 */
export function stepNearer(state: GameState): HexId | null {
  const { board } = state;
  const unused = new Set(playerOnTurn(state).tools.flatMap(({ rock, used }): RockType[] => (used ? [] : [rock])));
  if (unused.size === 0) return null;
  const steps = stepsToANugget(state, hexCount(board), true);
  let best: HexId | null = null;
  for (const hex of diggableHexes(state)) {
    if ((steps[hex] as number) <= 1 || !unused.has(board.cells[hex] as RockType)) continue;
    if (steps[hex] !== Infinity && (best === null || (steps[hex] as number) < (steps[best] as number))) best = hex;
  }
  return best;
}

/**
 * How many tools the player can still buy this turn, for a run that digs with
 * so many of their own: a full excavator lets go of the others, one for each.
 */
function purchasesOpen(state: GameState): (owned: number) => number {
  const { n_tools_max, purchases_per_turn_max } = state.rules;
  const allowed = purchases_per_turn_max === 'no limit' ? Infinity : purchases_per_turn_max - state.turn.bought;
  return (owned) => Math.min(allowed, n_tools_max - owned);
}

/** The place of the tool to get rid of, of those not `kept`. A way never buys more tools than there are places for. */
function leastUseful({ board, empty }: GameState, tools: readonly Tool[], kept: ReadonlySet<number>): number {
  const left = new Map<unknown, number>();
  for (const [hex, cell] of board.cells.entries()) if (!empty[hex]) left.set(cell, (left.get(cell) ?? 0) + 1);
  let best: number | null = null;
  const isLess = (a: Tool, b: Tool): boolean =>
    a.used !== b.used ? a.used : (left.get(a.rock) ?? 0) < (left.get(b.rock) ?? 0);
  for (const [place, tool] of tools.entries()) {
    if (!kept.has(place) && (best === null || isLess(tool, tools[best] as Tool))) best = place;
  }
  if (best === null) throw new RangeError('no tool can go');
  return best;
}

/** For each kind of rock on the board, every tool that could still dig it this turn, the cheapest first. */
function sourcesOf(state: GameState): Source[][] {
  const { players, onTurn, market, rules, board } = state;
  const { kinds } = groundOf(board);
  const sources = Array.from(kinds, (): Source[] => []);
  for (let i = 0; i < players.length; i++) {
    const { tools } = players[(onTurn + i) % players.length] as GameState['players'][number];
    for (const [place, { rock, used }] of tools.entries()) {
      if (used) continue;
      sources[kinds.indexOf(rock)]?.push(i === 0 ? { cost: 0, spot: null, own: place } : { cost: rules.excavator_fee, spot: null, own: null });
    }
  }
  for (const [spot, offer] of market.entries()) {
    if (offer !== null) sources[kinds.indexOf(offer.rock)]?.push({ cost: offer.price, spot, own: null });
  }
  for (const each of sources) each.sort((a, b) => a.cost - b.cost);
  return sources;
}

/**
 * For each hex, how many digs in a row reach a nugget when it is the first of
 * them, whatever they cost: counted up to `most`, and Infinity beyond. Unless
 * `all` are asked for, nuggets too far from this turn's digs to be reached
 * within `most` are left out.
 */
function stepsToANugget({ board, empty, turn }: GameState, most: number, all = false): number[] {
  const { touching, nuggets, kindAt } = groundOf(board);
  const steps = new Array<number>(kindAt.length).fill(Infinity);
  const inReach = (nugget: HexId): boolean =>
    all || turn.cleared.length === 0 || turn.cleared.some((hex) => distance(board, hex, nugget) <= most + 1);
  let edge = nuggets.filter((nugget) => !empty[nugget] && inReach(nugget));
  for (let digs = 1; digs <= most && edge.length > 0; digs++) {
    const further: HexId[] = [];
    for (const from of edge) {
      for (const next of touching[from] as readonly HexId[]) {
        if (steps[next] !== Infinity || empty[next] || kindAt[next] === NUGGET_KIND) continue;
        steps[next] = digs;
        further.push(next);
      }
    }
    edge = further;
  }
  return steps;
}

const NUGGET_KIND = -1;

/** What stays the same about a board, worked out once. */
interface Ground {
  /** The hexes each hex touches, the lowest first. */
  readonly touching: readonly (readonly HexId[])[];
  readonly nuggets: readonly HexId[];
  /** The rocks there are on it. */
  readonly kinds: readonly RockType[];
  /** The place in `kinds` of each hex's rock, or `NUGGET_KIND`. */
  readonly kindAt: readonly number[];
}

const GROUND = new WeakMap<Board, Ground>();

function groundOf(board: Board): Ground {
  let ground = GROUND.get(board);
  if (ground === undefined) {
    const kinds = [...new Set(board.cells.filter((cell): cell is RockType => cell !== 'nugget'))];
    ground = {
      touching: board.cells.map((_, hex) => neighbours(board, hex).sort((a, b) => a - b)),
      nuggets: board.cells.flatMap((_, hex) => (isNugget(board, hex) ? [hex] : [])),
      kinds,
      kindAt: board.cells.map((cell) => (cell === 'nugget' ? NUGGET_KIND : kinds.indexOf(cell))),
    };
    GROUND.set(board, ground);
  }
  return ground;
}
