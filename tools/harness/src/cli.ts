import { formatBoardReport, generateBatch, generateBoardWithAttempts, gridOf, reportOnBatch } from '@digdug/boardgen';
import {
  type Config,
  DEFAULT_CONFIG,
  isNotDecided,
  LOWER_COLUMNS,
  type LowerColumns,
  NotDecidedError,
  withGameValues,
} from '@digdug/config';
import { boardToText, nuggets } from '@digdug/core';

/**
 * The command line, for looking at boards without the pages. Node runs this
 * file as it is; there is nothing to build.
 */
const USAGE = `\
  pnpm board [<seed>]        one board, as text
  pnpm board:batch [<n>]     the report on n boards (docs/ARCHITECTURE.md)

Both take, until these are decided:
  --width=<columns>          10 if not given, the width to try first (Q17)
  --height=<hexes>           needed: nothing is decided or named to try (Q13)
  --lower=even|odd           even if not given; it matters only for odd widths (Q41)
`;

/** What was asked for, or a mistake in how it was asked. */
class UsageError extends Error {}

function main([command, ...args]: readonly string[]): void {
  if (command !== 'board' && command !== 'batch') throw new UsageError(`there is no command “${command ?? ''}”`);
  const config = configFrom(args);
  const [given] = args.filter((arg) => !arg.startsWith('--'));
  if (command === 'board') printBoard(given ?? 'digdug', config);
  else printReport(wholeNumber(given ?? String(config.engineering.board_checks.report_boards)), config);
}

function printBoard(seed: string, config: Config): void {
  const { board, attempts } = generateBoardWithAttempts(seed, config);
  const gold = nuggets(board).length;
  print(`# seed ${seed}, ${board.width} wide and ${board.height} deep, the ${board.lowerColumns} columns lower`);
  print(`# ${gold} ${gold === 1 ? 'nugget' : 'nuggets'}; made in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`);
  print(boardToText(board));
}

function printReport(boards: number, config: Config): void {
  print(formatBoardReport(reportOnBatch(generateBatch(config, boards), config)));
}

/** The config, with the candidates given for the numbers that are not decided. */
function configFrom(args: readonly string[]): Config {
  const option = (name: string): string | undefined =>
    args.find((arg) => arg.startsWith(`--${name}=`))?.slice(name.length + 3);
  const unknown = args.find((arg) => arg.startsWith('--') && !/^--(width|height|lower)=/.test(arg));
  if (unknown !== undefined) throw new UsageError(`there is no option ${unknown}`);

  const { board_width } = DEFAULT_CONFIG.game;
  const tryFirst = isNotDecided(board_width) ? board_width.first_to_try : undefined;
  const width = option('width') ?? (tryFirst === undefined ? undefined : String(tryFirst));
  const height = option('height');
  const lower = option('lower') ?? 'even';
  if (!LOWER_COLUMNS.includes(lower as LowerColumns)) throw new UsageError('--lower is even or odd');
  const config = withGameValues(DEFAULT_CONFIG, {
    ...(width === undefined ? {} : { board_width: wholeNumber(width) }),
    ...(height === undefined ? {} : { board_height: wholeNumber(height) }),
    lower_columns: lower as LowerColumns,
  });
  gridOf(config); // a size that is missing or impossible stops here, before anything is printed
  return config;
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
  // A mistake in the asking, a size no board can have, or a number that is still
  // a question: say it in a line, without a stack trace.
  const expected = [UsageError, RangeError, NotDecidedError].some((kind) => error instanceof kind);
  if (!expected || !(error instanceof Error)) throw error;
  process.stderr.write(`${error.message}\n\n${USAGE}`);
  process.exitCode = 2;
}
