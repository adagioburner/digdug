import type { Config, RockType } from '@digdug/config';
import type { Board, Seed } from '@digdug/core';

import { generateBoardWithAttempts } from './generate.ts';
import { type BoardMeasure, columnsOf, measureBoard, rockCounts } from './measure.ts';

/** Boards made one after another, for measuring. */
export interface Batch {
  readonly boards: readonly Board[];
  /** How many attempts each board took. */
  readonly attempts: readonly number[];
}

/** The seeds of a batch: `board-1`, `board-2` and so on. */
export function batchSeed(i: number): Seed {
  return `board-${i}`;
}

export function generateBatch(config: Config, count: number): Batch {
  const made = Array.from({ length: count }, (_, i) => generateBoardWithAttempts(batchSeed(i + 1), config));
  return { boards: made.map(({ board }) => board), attempts: made.map(({ attempts }) => attempts) };
}

/** One aim, what was measured, and whether it holds. */
export interface Check {
  readonly name: string;
  readonly aim: string;
  readonly measured: string;
  readonly holds: boolean;
}

/** A batch measured against the aims of GDD §2, with the numbers behind the checks. */
export interface BoardReport {
  readonly boards: number;
  readonly shape: string;
  readonly checks: readonly Check[];
  /** Lines of numbers that have no aim of their own. */
  readonly notes: readonly string[];
  readonly rocks: readonly RockType[];
  /** Each rock's share of the rock in each row, from the top. */
  readonly rocksByRow: readonly Readonly<Record<RockType, number>>[];
}

export function reportOnBatch({ boards, attempts }: Batch, config: Config): BoardReport {
  const { game, engineering } = config;
  const checks = engineering.board_checks;
  const rocks = game.rock_types;
  const measures = boards.map(measureBoard);
  const first = boards[0];
  if (first === undefined) throw new RangeError('a report needs at least one board');
  const { width, height, lowerColumns } = first;

  const rows = Array.from({ length: height }, (_, row) => sumRocks(measures.map((m) => m.rocksByRow[row] ?? rockCounts())));
  const all = sumRocks(rows);
  const rockHexes = total(all);
  const depths = sumRocks(measures.map((m) => m.depthSums));
  const band = Math.max(1, Math.round(checks.depth_band_share * height));
  const top = sumRocks(rows.slice(0, band));
  const bottom = sumRocks(rows.slice(-band));
  const topRocks = rocks.slice(0, checks.top_rocks);
  const bottomRocks = rocks.slice(-checks.bottom_rocks);
  const averageDepth = rocks.map((rock) => (all[rock] === 0 ? Number.NaN : depths[rock] / all[rock]));

  /** Rock hexes in clusters of each number of columns. */
  const byColumns = new Map<number, number>();
  for (const cluster of measures.flatMap((m) => m.clusters)) {
    const columns = columnsOf(cluster);
    byColumns.set(columns, (byColumns.get(columns) ?? 0) + cluster.hexes.length);
  }
  const { min: narrowest, max: widest } = game.cluster_width_share;
  const typical = [...byColumns]
    .filter(([columns]) => columns >= narrowest * width && columns <= widest * width)
    .reduce((sum, [, hexes]) => sum + hexes, 0);

  const nearest = measures.flatMap((m) => m.nearestNuggets);
  const nearestMean = mean(nearest);
  const touching = nearest.filter((steps) => steps === 1).length;
  const nuggets = measures.map((m) => m.nuggets);
  const nuggetTotal = nuggets.reduce((sum, n) => sum + n, 0);
  const aim = game.nugget_distance_average;

  return {
    boards: boards.length,
    shape: `${width} wide and ${height} deep, with the ${lowerColumns} columns half a hex lower`,
    checks: [
      share(`${list(topRocks)} in the top ${percent(checks.depth_band_share)} of the rows`, top, topRocks, checks.mostly_share),
      share(
        `${list(bottomRocks)} in the bottom ${percent(checks.depth_band_share)} of the rows`,
        bottom,
        bottomRocks,
        checks.mostly_share,
      ),
      {
        name: 'Rocks in their order from the top down',
        aim: 'each deeper on average than the one before',
        measured: rocks.map((rock, i) => `${rock} ${(averageDepth[i] as number).toFixed(2)}`).join(', '),
        holds: averageDepth.every((depth, i) => i === 0 || depth > (averageDepth[i - 1] as number)),
      },
      {
        name: `Rock in clusters that stand in ${percent(narrowest)} to ${percent(widest)} of the columns`,
        aim: `at least ${percent(checks.typical_share)}`,
        measured: percent(typical / rockHexes),
        holds: typical / rockHexes >= checks.typical_share,
      },
      none('Boards with one rock from side to side', measures.filter((m) => m.blocked).length),
      {
        name: 'Steps from a nugget to the nearest other, on average',
        aim: `${aim.min} to ${aim.max}`,
        measured: nearestMean.toFixed(2),
        holds: nearestMean >= aim.min && nearestMean <= aim.max,
      },
      {
        name: 'Nuggets that touch another',
        aim: `more than none and at most ${percent(checks.touching_share_max)}`,
        measured: percent(touching / nearest.length),
        holds: touching > 0 && touching / nearest.length <= checks.touching_share_max,
      },
      none('Boards with no nugget or no rock', measures.filter((m) => m.nuggets === 0 || m.clusters.length === 0).length),
    ],
    notes: [
      `Nuggets on a board: ${mean(nuggets).toFixed(1)} on average, from ${Math.min(...nuggets)} to ${Math.max(...nuggets)}, ` +
        `which is ${percent(nuggetTotal / (boards.length * width * height))} of the hexes`,
      `Steps from a nugget to the nearest other: ${distribution(tally(nearest), nearest.length)}`,
      `Columns a cluster stands in, by its share of the rock: ${distribution([...byColumns], rockHexes)}`,
      `Each rock's share of all the rock: ${rocks.map((rock) => `${rock} ${percent(all[rock] / rockHexes)}`).join(', ')}`,
      `Boards thrown away and made again: ${attempts.reduce((sum, n) => sum + n - 1, 0)}`,
    ],
    rocks,
    rocksByRow: rows.map((row) => {
      const inRow = total(row);
      return Object.fromEntries(rocks.map((rock) => [rock, inRow === 0 ? 0 : row[rock] / inRow])) as Record<RockType, number>;
    }),
  };
}

/** The report as plain text, one record on a line. */
export function formatBoardReport(report: BoardReport): string {
  const { boards, shape, checks, notes, rocks, rocksByRow } = report;
  const seeds = boards === 1 ? `seed ${batchSeed(1)}` : `seeds ${batchSeed(1)} to ${batchSeed(boards)}`;
  const width = Math.max(...rocks.map((rock) => rock.length)) + 2;
  return [
    `${boards} ${boards === 1 ? 'board' : 'boards'}, ${shape}. The ${seeds}.`,
    '',
    ...checks.map(({ name, aim, measured, holds }) => `${holds ? '[ok]  ' : '[MISS]'} ${name}: ${measured} (aim: ${aim})`),
    '',
    ...notes,
    '',
    "Each rock's share of the rock in each row, in percent, from the top row down:",
    `row${rocks.map((rock) => rock.padStart(width)).join('')}`,
    ...rocksByRow.map(
      (row, i) =>
        `${String(i + 1).padStart(3)}${rocks.map((rock) => (100 * row[rock]).toFixed(1).padStart(width)).join('')}`,
    ),
    '',
  ].join('\n');
}

/** A check that some rocks are together more than `least` of the rock counted. */
function share(name: string, counts: Readonly<Record<RockType, number>>, rocks: readonly RockType[], least: number): Check {
  const part = rocks.reduce((sum, rock) => sum + counts[rock], 0) / total(counts);
  return { name, aim: `more than ${percent(least)} of the rock there`, measured: percent(part), holds: part > least };
}

/** A check that something never happens. */
function none(name: string, times: number): Check {
  return { name, aim: 'none', measured: String(times), holds: times === 0 };
}

/** Adds up counts for each rock. */
function sumRocks(counts: readonly Readonly<Record<RockType, number>>[]): Record<RockType, number> {
  const sum = rockCounts();
  for (const count of counts) for (const rock of Object.keys(sum) as RockType[]) sum[rock] += count[rock];
  return sum;
}

function total(counts: Readonly<Record<RockType, number>>): number {
  return Object.values(counts).reduce((sum, count) => sum + count, 0);
}

function mean(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0) / values.length;
}

/** How often each value occurs, in order of the values. */
function tally(values: readonly number[]): [number, number][] {
  const times = new Map<number, number>();
  for (const value of values) times.set(value, (times.get(value) ?? 0) + 1);
  return [...times];
}

/** `3 at 87.7%, 4 at 3.0%`: each value with its share. */
function distribution(counts: readonly (readonly [number, number])[], of: number): string {
  return [...counts]
    .sort(([a], [b]) => a - b)
    .map(([value, count]) => `${value} at ${percent(count / of)}`)
    .join(', ');
}

/** `Sand, clay and ice`. */
function list(rocks: readonly RockType[]): string {
  const words = rocks.length > 1 ? `${rocks.slice(0, -1).join(', ')} and ${rocks.at(-1)}` : rocks.join('');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function percent(share: number): string {
  const value = 100 * share;
  return `${Number.isInteger(value) ? value : value.toFixed(1)}%`;
}
