import type { Config, RockType } from '@digdug/config';
import type { Board, Seed } from '@digdug/core';

import { generateBoardWithAttempts } from './generate.ts';
import { addRocks, measureBoard, sum, totals } from './measure.ts';

/** Boards made one after another, for measuring. */
export interface Batch {
  /** How many players the boards are for. */
  readonly players: number;
  readonly boards: readonly Board[];
  /** How many attempts each board took. */
  readonly attempts: readonly number[];
}

/** The seeds of a batch: `board-1`, `board-2` and so on. */
export function batchSeed(i: number): Seed {
  return `board-${i}`;
}

export function generateBatch(players: number, config: Config, count: number): Batch {
  const made = Array.from({ length: count }, (_, i) => generateBoardWithAttempts(batchSeed(i + 1), players, config));
  return { players, boards: made.map(({ board }) => board), attempts: made.map(({ attempts }) => attempts) };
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
  readonly players: number;
  readonly boards: number;
  readonly shape: string;
  readonly checks: readonly Check[];
  /** Lines of numbers that have no aim of their own. */
  readonly notes: readonly string[];
  readonly rocks: readonly RockType[];
  /** Each rock's share of the rock in each row, from the top. */
  readonly rocksByRow: readonly Readonly<Record<RockType, number>>[];
}

export function reportOnBatch({ players, boards, attempts }: Batch, config: Config): BoardReport {
  const { game, engineering } = config;
  const checks = engineering.board_checks;
  const { rock_types: rockTypes, cluster_columns: columns, nugget_distance_average: distances } = game;
  const [first] = boards;
  if (first === undefined) throw new RangeError('a report needs at least one board');
  const { width, height, lowerColumns } = first;

  const measures = boards.map(measureBoard);
  const { hexes, nuggets, rocksByRow, rocks, rockHexes, nearestNuggets, nearestAverage, ...found } = totals(measures, game);
  const depths = addRocks(measures.map((m) => m.depthSums));
  const averageDepth = rockTypes.map((rock) => (rocks[rock] === 0 ? Number.NaN : depths[rock] / rocks[rock]));

  const band = Math.max(1, Math.round(checks.depth_band_share * height));
  const top = addRocks(rocksByRow.slice(0, band));
  const bottom = addRocks(rocksByRow.slice(-band));
  const theTop = `the top ${percent(checks.depth_band_share)} of the rows`;
  const theBottom = `the bottom ${percent(checks.depth_band_share)} of the rows`;
  const topRocks = rockTypes.slice(0, checks.top_rocks);
  const bottomRocks = rockTypes.slice(-checks.bottom_rocks);

  const typical = found.rockInTypicalClusters / rockHexes;
  const nearest = nearestAverage ?? Number.NaN;
  const onEach = measures.map((m) => m.nuggets);
  const forEachPlayer = nuggets / boards.length / players;
  const sizes = measures.flatMap((m) => m.clusters.map((cluster) => cluster.hexes.length));

  return {
    players,
    boards: boards.length,
    shape: `${width} wide and ${height} deep, with the ${lowerColumns} columns half a hex lower`,
    checks: [
      ...(game.rocks_by_depth
        ? [
            share(`${list(topRocks)} in ${theTop}`, top, topRocks, checks.mostly_share),
            share(`${list(bottomRocks)} in ${theBottom}`, bottom, bottomRocks, checks.mostly_share),
            {
              name: 'Rocks in their order from the top down',
              aim: 'each deeper on average than the one before',
              measured: rockTypes.map((rock, i) => `${rock} ${(averageDepth[i] as number).toFixed(2)}`).join(', '),
              holds: averageDepth.every((depth, i) => i === 0 || depth > (averageDepth[i - 1] as number)),
            },
          ]
        : [
            equal(`Each rock's share of the rock in ${theTop}`, top, rockTypes, checks.equal_within),
            equal(`Each rock's share of the rock in ${theBottom}`, bottom, rockTypes, checks.equal_within),
          ]),
      {
        name: `Rock in clusters that stand in ${columns.min} to ${columns.max} columns`,
        aim: `at least ${percent(checks.typical_share)}`,
        measured: percent(typical),
        holds: typical >= checks.typical_share,
      },
      none(
        `Boards with a cluster of more than ${game.cluster_size_max} hexes`,
        measures.filter((m) => m.clusters.some(({ hexes: { length } }) => length > game.cluster_size_max)).length,
      ),
      none('Boards with one rock from side to side', measures.filter((m) => m.blocked).length),
      {
        name: 'Steps from a nugget to the nearest other, on average',
        aim: `${distances.min} to ${distances.max}`,
        measured: nearest.toFixed(2),
        holds: nearest >= distances.min && nearest <= distances.max,
      },
      none(
        `Nuggets closer than ${game.nugget_distance_min} steps to another`,
        nearestNuggets.filter((steps) => steps < game.nugget_distance_min).length,
      ),
      none(
        `Boards with a nugget in the first ${game.nugget_free_rows} rows`,
        measures.filter((m) => m.rowsAboveNuggets < game.nugget_free_rows).length,
      ),
      none('Boards with no nugget', measures.filter((m) => m.nuggets === 0).length),
    ],
    notes: [
      `Nuggets on a board: ${(nuggets / boards.length).toFixed(1)} on average, from ${Math.min(...onEach)} ` +
        `to ${Math.max(...onEach)}, which is ${percent(nuggets / hexes)} of the hexes and ${forEachPlayer.toFixed(1)} for each player`,
      `Steps from a nugget to the nearest other: ${distribution(tally(nearestNuggets), nearestNuggets.length)}`,
      `Hexes in a cluster: ${(sum(sizes) / sizes.length).toFixed(1)} on average; ${distribution(tally(sizes), sizes.length)}`,
      `Columns a cluster stands in, by its share of the rock: ${distribution([...found.rockByColumns], rockHexes)}`,
      `Each rock's share of all the rock: ${rockTypes.map((rock) => `${rock} ${percent(rocks[rock] / rockHexes)}`).join(', ')}`,
      `Boards thrown away and made again: ${sum(attempts) - attempts.length}`,
    ],
    rocks: rockTypes,
    rocksByRow: rocksByRow.map((row) => {
      const inRow = sum(Object.values(row));
      return Object.fromEntries(rockTypes.map((rock) => [rock, inRow === 0 ? 0 : row[rock] / inRow])) as Record<RockType, number>;
    }),
  };
}

/** The report as plain text, one record on a line. */
export function formatBoardReport(report: BoardReport): string {
  const { players, boards, shape, checks, notes, rocks, rocksByRow } = report;
  const seeds = boards === 1 ? `seed ${batchSeed(1)}` : `seeds ${batchSeed(1)} to ${batchSeed(boards)}`;
  const width = Math.max(...rocks.map((rock) => rock.length)) + 2;
  return [
    `${boards} ${boards === 1 ? 'board' : 'boards'} for ${players} players, ${shape}. The ${seeds}.`,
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
  const part = sum(rocks.map((rock) => counts[rock])) / sum(Object.values(counts));
  return { name, aim: `more than ${percent(least)} of the rock there`, measured: percent(part), holds: part > least };
}

/** A check that every rock has about the same share of the rock counted (Q64). */
function equal(
  name: string,
  counts: Readonly<Record<RockType, number>>,
  rocks: readonly RockType[],
  within: number,
): Check {
  const all = sum(Object.values(counts));
  const shares = rocks.map((rock) => counts[rock] / all);
  const even = 1 / rocks.length;
  return {
    name,
    aim: `${percent(even)} each, give or take ${percent(within)}`,
    measured: `${percent(Math.min(...shares))} to ${percent(Math.max(...shares))}`,
    holds: shares.every((part) => Math.abs(part - even) <= within),
  };
}

/** A check that something never happens. */
function none(name: string, times: number): Check {
  return { name, aim: 'none', measured: String(times), holds: times === 0 };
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
