import { type GameConfig, type Range, ROCK_TYPES, type RockType } from '@digdug/config';
import {
  allHexes,
  type Board,
  cellAt,
  colOf,
  depthShare,
  distance,
  type HexId,
  neighbours,
  NUGGET,
  nuggets,
  rowOf,
} from '@digdug/core';

/** Hexes of one rock, each touching another of them, as a player meets them. */
export interface Cluster {
  readonly rock: RockType;
  readonly hexes: readonly HexId[];
  /** The columns it stands in, first and last. It has no gap between them. */
  readonly cols: Range;
}

/** How many columns a cluster stands in: the width it blocks (GDD §2, Q15). */
export function columnsOf({ cols }: Cluster): number {
  return cols.max - cols.min + 1;
}

/** Whether a cluster reaches from one side of the board to the other. */
export function reachesAcross(board: Board, cluster: Cluster): boolean {
  return columnsOf(cluster) === board.width;
}

/** The cluster a hex is part of, or undefined for a nugget. */
export function clusterAt(board: Board, hex: HexId): Cluster | undefined {
  const rock = cellAt(board, hex);
  if (rock === NUGGET) return undefined;
  const found = new Set([hex]);
  // A Set gives back what is added while it is being gone through.
  for (const at of found) {
    for (const next of neighbours(board, at)) if (cellAt(board, next) === rock) found.add(next);
  }
  const hexes = [...found];
  const cols = hexes.map((at) => colOf(board, at));
  return { rock, hexes, cols: { min: Math.min(...cols), max: Math.max(...cols) } };
}

/** Every cluster on a board. */
export function findClusters(board: Board): Cluster[] {
  const seen = new Set<HexId>();
  const clusters: Cluster[] = [];
  for (const hex of allHexes(board)) {
    const cluster = seen.has(hex) ? undefined : clusterAt(board, hex);
    if (cluster === undefined) continue;
    for (const at of cluster.hexes) seen.add(at);
    clusters.push(cluster);
  }
  return clusters;
}

/** What the report counts on one board. */
export interface BoardMeasure {
  readonly board: Board;
  readonly clusters: readonly Cluster[];
  /** Whether some cluster reaches from side to side. */
  readonly blocked: boolean;
  readonly nuggets: number;
  /** Rows above the highest nugget; every row if there is no nugget. */
  readonly rowsAboveNuggets: number;
  /** For each nugget, the steps to the nearest other; empty if there is no other. */
  readonly nearestNuggets: readonly number[];
  /** How many hexes of each rock each row has, from the top. */
  readonly rocksByRow: readonly Readonly<Record<RockType, number>>[];
  /** The depths of each rock's hexes added up, each as a share of the board's. */
  readonly depthSums: Readonly<Record<RockType, number>>;
}

export function measureBoard(board: Board): BoardMeasure {
  const clusters = findClusters(board);
  const gold = nuggets(board);
  const rocksByRow = Array.from({ length: board.height }, () => rockCounts());
  const depthSums = rockCounts();
  for (const hex of allHexes(board)) {
    const cell = cellAt(board, hex);
    if (cell === NUGGET) continue;
    (rocksByRow[rowOf(board, hex)] as Record<RockType, number>)[cell] += 1;
    depthSums[cell] += depthShare(board, hex);
  }
  return {
    board,
    clusters,
    blocked: clusters.some((cluster) => reachesAcross(board, cluster)),
    nuggets: gold.length,
    rowsAboveNuggets: Math.min(board.height, ...gold.map((hex) => rowOf(board, hex))),
    nearestNuggets: gold.flatMap((hex) => stepsToNearest(board, hex, gold) ?? []),
    rocksByRow,
    depthSums,
  };
}

/** Steps from a hex to the nearest nugget on another hex, or undefined if there is none. */
export function stepsToNearestNugget(board: Board, hex: HexId): number | undefined {
  return stepsToNearest(board, hex, nuggets(board));
}

function stepsToNearest(board: Board, hex: HexId, among: readonly HexId[]): number | undefined {
  const steps = among.filter((other) => other !== hex).map((other) => distance(board, hex, other));
  return steps.length === 0 ? undefined : Math.min(...steps);
}

/** One board or many, added up. */
export interface Totals {
  readonly hexes: number;
  readonly nuggets: number;
  /** Hexes of each rock in each row, from the top, over all the boards. */
  readonly rocksByRow: readonly Readonly<Record<RockType, number>>[];
  /** Hexes of each rock on all the boards. */
  readonly rocks: Readonly<Record<RockType, number>>;
  readonly rockHexes: number;
  /** For each nugget that has another on its board, the steps to the nearest one. */
  readonly nearestNuggets: readonly number[];
  /** The average of those, or undefined if there are none. */
  readonly nearestAverage: number | undefined;
  /** Rock hexes in clusters that stand in each number of columns. */
  readonly rockByColumns: ReadonlyMap<number, number>;
  /** Rock hexes in clusters as wide as Andrei's aim (`cluster_width_share`). */
  readonly rockInTypicalClusters: number;
}

/** Adds up boards of one size. */
export function totals(measures: readonly BoardMeasure[], { cluster_width_share }: GameConfig): Totals {
  const [first] = measures;
  if (first === undefined) throw new RangeError('there are no boards to add up');
  const { width, height } = first.board;
  const rocksByRow = Array.from({ length: height }, (_, row) =>
    addRocks(measures.map((m) => m.rocksByRow[row] ?? rockCounts())),
  );
  const rocks = addRocks(rocksByRow);
  const nearestNuggets = measures.flatMap((m) => m.nearestNuggets);

  const rockByColumns = new Map<number, number>();
  for (const cluster of measures.flatMap((m) => m.clusters)) {
    const columns = columnsOf(cluster);
    rockByColumns.set(columns, (rockByColumns.get(columns) ?? 0) + cluster.hexes.length);
  }
  const typical = [...rockByColumns].filter(
    ([columns]) => columns >= cluster_width_share.min * width && columns <= cluster_width_share.max * width,
  );

  return {
    hexes: measures.length * width * height,
    nuggets: sum(measures.map((m) => m.nuggets)),
    rocksByRow,
    rocks,
    rockHexes: sum(Object.values(rocks)),
    nearestNuggets,
    nearestAverage: nearestNuggets.length === 0 ? undefined : sum(nearestNuggets) / nearestNuggets.length,
    rockByColumns,
    rockInTypicalClusters: sum(typical.map(([, hexes]) => hexes)),
  };
}

/** Counts for each rock, added up. */
export function addRocks(counts: readonly Readonly<Record<RockType, number>>[]): Record<RockType, number> {
  const added = rockCounts();
  for (const count of counts) for (const rock of ROCK_TYPES) added[rock] += count[rock];
  return added;
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

/** A count for each rock, all at 0. */
export function rockCounts(): Record<RockType, number> {
  return Object.fromEntries(ROCK_TYPES.map((rock) => [rock, 0])) as Record<RockType, number>;
}

