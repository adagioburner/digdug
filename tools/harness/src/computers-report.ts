import { availableParallelism, cpus } from 'node:os';
import { Worker } from 'node:worker_threads';

import type { Config } from '@digdug/config';

import { isPlayer, playerNamed, type Tally, type ThinkingTime } from './computer.ts';
import { average, count, gameSeed, type GameSummary, measure, percent, percentile, seeds, sum, summary, table } from './games-report.ts';
import { playGame } from './play-game.ts';

/** A batch of games between computers, or between computers and somebody else. */
export interface Batch {
  /** Boards, each played once from every seating that differs. */
  readonly boards: number;
  readonly players: number;
  readonly time: ThinkingTime;
  /** Who plays: one name for all seats, or two, the first in one seat and the second in all the others. */
  readonly names: readonly [string] | readonly [string, string];
}

/** One game of a batch, named so that another thread can play it. */
export interface Job {
  readonly board: number;
  /** The seat the first of two names has. */
  readonly seat: number;
}

export interface JobResult {
  readonly job: Job;
  readonly game: GameSummary;
  readonly tally: Tally;
}

export function jobsOf({ boards, players, names }: Batch): Job[] {
  const seats = Array.from({ length: names.length === 1 ? 1 : players }, (_, seat) => seat);
  return Array.from({ length: boards }, (_, i) => i + 1).flatMap((board) => seats.map((seat) => ({ board, seat })));
}

export function playJob({ players, time, names }: Batch, job: Job, config: Config): JobResult {
  const seed = gameSeed(job.board);
  const tally: Tally = { imagined: [] };
  const [first, others = first] = names;
  const seats = Array.from({ length: players }, (_, seat) => playerNamed(seat === job.seat ? first : others, time, seed, config, tally));
  return { job, game: summary(playGame(seed, seats, config)), tally };
}

/** Plays a batch on every core there is, and calls `onGame` after each game. The results come in the order of the jobs. */
export async function playBatch(batch: Batch, config: Config, onGame: (done: number, of: number) => void = () => {}): Promise<JobResult[]> {
  for (const name of batch.names) if (!isPlayer(name)) throw new RangeError(`there is no player “${name}”`);
  const jobs = jobsOf(batch);
  const results: JobResult[] = [];
  let next = 0;
  let done = 0;
  const work = (): Promise<void> =>
    new Promise((resolve, reject) => {
      const worker = new Worker(new URL('./computers-worker.ts', import.meta.url), { workerData: { batch, config } });
      const giveNext = (): void => {
        const at = next++;
        const job = jobs[at];
        if (job === undefined) {
          void worker.terminate().then(() => resolve());
          return;
        }
        worker.once('message', (result: JobResult) => {
          results[at] = result;
          onGame(++done, jobs.length);
          giveNext();
        });
        worker.postMessage(job);
      };
      worker.once('error', reject);
      giveNext();
    });
  await Promise.all(Array.from({ length: Math.min(availableParallelism(), jobs.length) }, work));
  return results;
}

/** What a batch showed. Numbers in seconds depend on the machine, so the report names it. */
export function formatComputersReport(batch: Batch, results: readonly JobResult[], config: Config): string {
  const { players, time, names, boards } = batch;
  const m = measure(players, config, results.map(({ game }) => game));
  const games = results.length;
  // Imagined games get shorter as the board empties, so the average says little of the turns with most to think about.
  const onFirst = average(results.flatMap(({ tally }) => tally.imagined.slice(0, 1)));
  const onAll = average(results.flatMap(({ tally }) => tally.imagined));
  const { turns } = config.game;
  const thinking = 'seconds' in time ? `${count(time.seconds, 'second')} a turn` : `${count(time.imagined, 'imagined game')} a turn`;
  const [cpu] = cpus();
  return [
    `${count(games, 'game')} with ${players} players on ${seeds(boards)}${names.length > 1 ? ', every board from every seating' : ''}.`,
    `Thinking time: ${thinking}. On average it came to ${Math.round(onFirst)} imagined games on the first turn, and ${Math.round(onAll)} a turn over the whole game.`,
    `The machine: ${cpu?.model.trim() ?? 'unknown'}, ${count(cpus().length, 'core')}, Node ${process.versions.node}.`,
    '',
    table(
      ['players', 'turns', '10th to 90th', 'rounds', 'all passed', 'left then', 'nuggets a turn', 'tools bought', 'coins, first', 'and last'],
      [
        [
          String(players),
          average(m.turns).toFixed(1),
          `${percentile(m.turns, 0.1)} to ${percentile(m.turns, 0.9)}`,
          m.rounds.toFixed(1),
          percent(m.passedOut, games),
          m.passedOut === 0 ? '-' : m.leftBehind.toFixed(1),
          m.nuggetsPerTurn.toFixed(2),
          m.boughtPerPlayer.toFixed(1),
          m.winnersMoney.toFixed(0),
          m.lastPlayersMoney.toFixed(0),
        ],
      ],
    ),
    '',
    `Andrei's aim is about ${turns.min} turns with ${config.game.players.min} players, up to about ${turns.max} with ${config.game.players.max} (Q49).`,
    `Games won by each seat, from the first to play, a shared win counting for each winner: ${m.wins.map((wins) => percent(wins, games)).join(', ')}.`,
    ...(names.length > 1 ? againstEachOther(batch, results) : []),
    '',
  ].join('\n');
}

/** How one version did against another: a shared win is shared here, so that the shares add up to all the games. */
function againstEachOther({ names, players }: Batch, results: readonly JobResult[]): string[] {
  const won = sum(
    results.map(({ job, game }) => (game.winners.includes(job.seat) ? 1 / game.winners.length : 0)),
  );
  const games = results.length;
  const share = won / games;
  // One standard error of a share, for how far chance alone would move it.
  const chance = Math.sqrt((share * (1 - share)) / games);
  return [
    '',
    `${names[0]}, in one seat against ${players - 1} of ${names[1]}, won ${percent(won, games)} of the games, give or take ${Math.round(200 * chance)}.`,
    `Playing no better and no worse, it would win ${percent(1, players)}.`,
  ];
}
