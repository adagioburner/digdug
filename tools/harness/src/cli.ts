import { formatBoardReport, generateBatch, generateBoardWithAttempts, reportOnBatch } from '@digdug/boardgen';
import { type Config, DEFAULT_CONFIG, withGameValues, withHeightsToTry } from '@digdug/config';
import { boardToText, nuggets } from '@digdug/core';

/**
 * The command line, for looking at boards without the pages. Node runs this
 * file as it is; there is nothing to build.
 */
const USAGE = `\
  pnpm board [<seed>]        one board, as text
  pnpm board:batch [<n>]     the report on n boards (docs/ARCHITECTURE.md)

Both take:
  --players=<n>              how many the boards are for; 2 if not given
  --height=<hexes>           another depth than the one to try for that many (Q47)
`;

/** What was asked for, or a mistake in how it was asked. */
class UsageError extends Error {}

function main([command, ...args]: readonly string[]): void {
  if (command !== 'board' && command !== 'batch') throw new UsageError(`there is no command “${command ?? ''}”`);
  const { players, config } = askedFor(args);
  const [given] = args.filter((arg) => !arg.startsWith('--'));
  if (command === 'board') printBoard(given ?? 'digdug', players, config);
  else printReport(wholeNumber(given ?? String(config.engineering.board_checks.report_boards)), players, config);
}

function printBoard(seed: string, players: number, config: Config): void {
  const { board, attempts } = generateBoardWithAttempts(seed, players, config);
  const gold = nuggets(board).length;
  print(`# seed ${seed} for ${players} players, ${board.width} wide and ${board.height} deep`);
  print(`# ${gold} ${gold === 1 ? 'nugget' : 'nuggets'}; made in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`);
  print(boardToText(board));
}

function printReport(boards: number, players: number, config: Config): void {
  print(formatBoardReport(reportOnBatch(generateBatch(players, config, boards), config)));
}

/** How many players were asked for, and the config with a depth to try for them. */
function askedFor(args: readonly string[]): { players: number; config: Config } {
  const option = (name: string): number | undefined => {
    const given = args.find((arg) => arg.startsWith(`--${name}=`));
    return given === undefined ? undefined : wholeNumber(given.slice(name.length + 3));
  };
  const unknown = args.find((arg) => arg.startsWith('--') && !/^--(players|height)=/.test(arg));
  if (unknown !== undefined) throw new UsageError(`there is no option ${unknown}`);

  const { min, max } = DEFAULT_CONFIG.game.players;
  const players = option('players') ?? min;
  if (players < min || players > max) throw new UsageError(`a game takes ${min} to ${max} players, not ${players}`);
  const height = option('height');
  const tried = withHeightsToTry(DEFAULT_CONFIG);
  return { players, config: height === undefined ? tried : withGameValues(tried, { board_height: { [players]: height } }) };
}

function wholeNumber(text: string): number {
  if (!/^\d+$/.test(text) || Number(text) === 0) throw new UsageError(`“${text}” is not a whole number above 0`);
  return Number(text);
}

function print(text: string): void {
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
}

try {
  main(process.argv.slice(2));
} catch (error) {
  // A mistake in the asking: say it in a line, without a stack trace.
  if (!(error instanceof UsageError)) throw error;
  process.stderr.write(`${error.message}\n\n${USAGE}`);
  process.exitCode = 2;
}
