import type { Config, RockType, StandInKnobs } from '@digdug/config';
import {
  type Action,
  type Board,
  cellAt,
  type Dig,
  diggableHexes,
  distance,
  type GameState,
  type HexId,
  hexCount,
  isNugget,
  neighbours,
  playerOnTurn,
  rowOf,
  type Seat,
} from '@digdug/core';

/**
 * The stand-in players: a fixed rule that plays a plausible game, so that whole
 * games can be written out and counted. They are not the computer player, and
 * answer nothing of Q33. docs/ARCHITECTURE.md has the rule in words.
 *
 * The two kinds differ in one thing: `uses-all` digs with other players' tools
 * where it pays, and `own-only` never does.
 */
export const STAND_INS = ['uses-all', 'own-only'] as const;

export type StandIn = (typeof STAND_INS)[number];

/**
 * What a stand-in does next. It is asked again after every action, and an exact
 * function of the game: every tie goes to the lowest hex, seat, place or spot.
 */
export function standInAction(state: GameState, kind: StandIn, knobs: StandInKnobs): Action {
  const { board, rules, turn } = state;
  const collected = turn.cleared.some((hex) => isNugget(board, hex));
  const run = cheapestRun(state, kind, knobs.run_digs_max);
  // 1. A run to a nugget that pays for itself. With no nugget yet this turn, one that does not
  //    will do as well: a tool it buys is the stand-in's own from then on.
  if (run !== null && (run.cost < rules.nugget_reward || !collected)) return firstStep(state, run);
  // 2. Still no nugget: a step towards the one that needs the least buying.
  const step = collected ? null : towardsANugget(state);
  if (step !== null) return step;
  // 3. Nothing done at all: a tool for a rock it has none for.
  const idle = turn.cleared.length === 0 && turn.bought === 0;
  return (idle ? somethingItLacks(state) : null) ?? { type: 'endTurn' };
}

/** Every seat's starting tools: for the two rocks there are most of in the top of the board. */
export function standInStartingTools(board: Board, players: number, { game, engineering }: Config): RockType[][] {
  const rows = Math.max(1, Math.round(engineering.board_checks.depth_band_share * board.height));
  const inTheTop = countRocks(board, (hex) => rowOf(board, hex) < rows);
  const most = [...game.rock_types].sort((a, b) => (inTheTop.get(b) ?? 0) - (inTheTop.get(a) ?? 0));
  return Array.from({ length: players }, () => most.slice(0, game.starting_tools));
}

/** A tool that could dig a rock now, with what that would cost: one in an excavator, or one to buy first. */
type Source = { readonly cost: number } & (
  | { readonly from: 'excavator'; readonly owner: Seat; readonly tool: number }
  | { readonly from: 'market'; readonly spot: number }
);

/** Digs in a row, each touching the one before, that end beside a nugget. */
interface Run {
  readonly hexes: readonly HexId[];
  readonly sources: readonly Source[];
  readonly cost: number;
}

/**
 * The cheapest run to one more nugget, of those of at most `most` digs that the
 * player can pay for. Of runs that cost the same, the shortest. Null when there
 * is none.
 */
function cheapestRun(state: GameState, kind: StandIn, most: number): Run | null {
  const { board } = state;
  const { money } = playerOnTurn(state);
  const sources = toolsForEachRock(state, kind);
  const steps = stepsToANugget(state, most);
  const touching = touchingHexes(board);
  let best: Run | null = null;

  const hexes: HexId[] = [];
  const chosen: Source[] = [];
  const go = (hex: HexId, costBefore: number): void => {
    const rock = board.cells[hex];
    const source = sources.get(rock as RockType)?.[hexes.filter((other) => board.cells[other] === rock).length];
    if (source === undefined) return;
    const cost = costBefore + source.cost;
    const digs = hexes.length + 1;
    if (cost > money) return;
    if (best !== null && (cost > best.cost || (cost === best.cost && digs >= best.hexes.length))) return;

    hexes.push(hex);
    chosen.push(source);
    if (steps[hex] === 1) {
      best = { hexes: [...hexes], sources: [...chosen], cost };
    } else {
      for (const next of touching[hex] as readonly HexId[]) {
        if (digs + (steps[next] as number) <= most && !hexes.includes(next)) go(next, cost);
      }
    }
    hexes.pop();
    chosen.pop();
  };
  for (const hex of diggableHexes(state)) if ((steps[hex] as number) <= most) go(hex, 0);

  return best;
}

/** What a run starts with: the first tool it has to buy, or else its first dig. */
function firstStep(state: GameState, { hexes, sources }: Run): Action {
  const needed = sources.flatMap((source) => (source.from === 'excavator' && source.owner === state.onTurn ? [source.tool] : []));
  for (const source of sources) if (source.from === 'market') return purchase(state, source.spot, needed);
  const { owner, tool } = sources[0] as Extract<Source, { from: 'excavator' }>;
  return { type: 'dig', hex: hexes[0] as HexId, owner, tool };
}

/** For each rock, every tool that can still dig it this turn, the cheapest first. */
function toolsForEachRock(state: GameState, kind: StandIn): Map<RockType, Source[]> {
  const { players, onTurn, market, rules } = state;
  const sources = new Map<RockType, Source[]>(rules.rock_types.map((rock) => [rock, []]));
  for (let i = 0; i < (kind === 'uses-all' ? players.length : 1); i++) {
    const owner = (onTurn + i) % players.length;
    for (const [tool, { rock, used }] of (players[owner] as GameState['players'][number]).tools.entries()) {
      if (!used) sources.get(rock)?.push({ cost: i === 0 ? 0 : rules.excavator_fee, from: 'excavator', owner, tool });
    }
  }
  for (const [spot, { rock, price }] of market.entries()) sources.get(rock)?.push({ cost: price, from: 'market', spot });
  for (const each of sources.values()) each.sort((a, b) => a.cost - b.cost);
  return sources;
}

/**
 * For each hex, how many digs in a row reach a nugget when it is the first of
 * them, counted up to `most`, and Infinity beyond.
 */
function stepsToANugget({ board, empty, turn }: GameState, most: number): number[] {
  const steps = new Array<number>(hexCount(board)).fill(Infinity);
  const touching = touchingHexes(board);
  // Once something was dug this turn, a run starts beside it, and nuggets further off are out of reach.
  const near = (nugget: HexId): boolean =>
    turn.cleared.length === 0 || turn.cleared.some((hex) => distance(board, hex, nugget) <= most + 1);
  let edge = nuggetsLeft(board, empty).filter(near);
  for (let digs = 1; digs <= most; digs++) {
    const further: HexId[] = [];
    for (const next of edge.flatMap((hex) => touching[hex] as readonly HexId[])) {
      if (empty[next] || isNugget(board, next) || (steps[next] as number) < Infinity) continue;
      steps[next] = digs;
      further.push(next);
    }
    edge = further;
  }
  return steps;
}

/**
 * The next step on the way to a nugget that needs the least buying, and of
 * those the shortest. A rock it holds a tool for needs none, one for sale needs
 * its lowest price, and any other closes the way. It digs with its own tools,
 * and buys where it has none for the rock. Null when the way is closed, when the
 * tool it needs was used this turn, or when it cannot pay for the one it lacks.
 */
function towardsANugget(state: GameState): Action | null {
  const { board, empty, market, rules } = state;
  const { money, tools } = playerOnTurn(state);
  const touching = touchingHexes(board);
  const offers = new Map(rules.rock_types.map((rock) => [rock, cheapestOffer(state, rock)]));

  // Coins count first and digs second: no way is as long as the board has hexes.
  const coin = hexCount(board);
  const through = (rock: RockType): number => {
    if (tools.some((tool) => tool.rock === rock)) return 1;
    const spot = offers.get(rock) ?? null;
    return spot === null ? Infinity : 1 + coin * (market[spot] as GameState['market'][number]).price;
  };
  const effort = new Map(rules.rock_types.map((rock) => [rock, through(rock)]));

  // What is still ahead from each hex on, worked outwards from the nuggets.
  const ahead = new Array<number>(hexCount(board)).fill(Infinity);
  const open = nuggetsLeft(board, empty);
  for (const hex of open) {
    const from = isNugget(board, hex) ? 0 : (ahead[hex] as number);
    for (const next of touching[hex] as readonly HexId[]) {
      if (empty[next] || isNugget(board, next)) continue;
      const whole = from + (effort.get(cellAt(board, next) as RockType) as number);
      if (whole >= (ahead[next] as number)) continue;
      ahead[next] = whole;
      open.push(next);
    }
  }

  let start: HexId | null = null;
  for (const hex of diggableHexes(state)) {
    if ((ahead[hex] as number) < (start === null ? Infinity : (ahead[start] as number))) start = hex;
  }
  if (start === null) return null;

  const rock = cellAt(board, start);
  const tool = tools.findIndex((own) => own.rock === rock && !own.used);
  if (tool >= 0) return { type: 'dig', hex: start, owner: state.onTurn, tool } satisfies Dig;
  const spot = offers.get(rock as RockType) ?? null;
  if (tools.some((own) => own.rock === rock) || spot === null) return null;
  return (market[spot] as GameState['market'][number]).price <= money ? purchase(state, spot) : null;
}

/** Buys the cheapest market tool for a rock it holds no tool for, if it can. */
function somethingItLacks(state: GameState): Action | null {
  const { market } = state;
  const { money, tools } = playerOnTurn(state);
  let best: number | null = null;
  for (const [spot, { rock, price }] of market.entries()) {
    if (price > money || tools.some((own) => own.rock === rock)) continue;
    if (best === null || price < (market[best] as GameState['market'][number]).price) best = spot;
  }
  return best === null ? null : purchase(state, best);
}

/**
 * Buys the tool at a spot. A full excavator gets rid of the tool with the least
 * rock left on the board, of those not `needed`. A run is shorter than an
 * excavator is large, so there always is one.
 */
function purchase(state: GameState, spot: number, needed: readonly number[] = []): Action {
  const { board, empty, rules } = state;
  const { tools } = playerOnTurn(state);
  if (tools.length < rules.n_tools_max) return { type: 'buy', spot, discard: null };
  const left = countRocks(board, (hex) => !empty[hex]);
  const leftFor = tools.map(({ rock }, tool) => (needed.includes(tool) ? Infinity : (left.get(rock) ?? 0)));
  return { type: 'buy', spot, discard: leftFor.indexOf(Math.min(...leftFor)) };
}

/** The spot of the cheapest tool on the market for a rock, or null when there is none. */
function cheapestOffer({ market }: GameState, rock: RockType): number | null {
  let best: number | null = null;
  for (const [spot, offer] of market.entries()) {
    if (offer.rock !== rock) continue;
    if (best === null || offer.price < (market[best] as GameState['market'][number]).price) best = spot;
  }
  return best;
}

/** How many hexes of each rock there are among those that count. */
function countRocks(board: Board, counts: (hex: HexId) => boolean): Map<RockType, number> {
  const rocks = new Map<RockType, number>();
  for (const [hex, cell] of board.cells.entries()) {
    if (cell !== 'nugget' && counts(hex)) rocks.set(cell, (rocks.get(cell) ?? 0) + 1);
  }
  return rocks;
}

function nuggetsLeft(board: Board, empty: readonly boolean[]): HexId[] {
  return board.cells.flatMap((cell, hex) => (cell === 'nugget' && !empty[hex] ? [hex] : []));
}

/** The hexes each hex touches, in the order of their ids. A board never changes, so they are worked out once. */
const TOUCHING = new WeakMap<Board, readonly (readonly HexId[])[]>();

function touchingHexes(board: Board): readonly (readonly HexId[])[] {
  let table = TOUCHING.get(board);
  if (table === undefined) {
    table = board.cells.map((_, hex) => neighbours(board, hex).sort((a, b) => a - b));
    TOUCHING.set(board, table);
  }
  return table;
}
