import { formatBoardReport, generateBatch, generateBoardWithAttempts, reportOnBatch } from '@digdug/boardgen';
import { type Config, DEFAULT_CONFIG, withGameValues } from '@digdug/config';
import { boardToText, nuggets } from '@digdug/core';

import { isPlayer, type ThinkingTime } from './computer.ts';
import { computerGameToText } from './computer-text.ts';
import { type Batch, formatComputersReport, playBatch } from './computers-report.ts';
import { gameToText } from './game-text.ts';
import { formatDepthsReport, formatGamesReport } from './games-report.ts';
import { playStandInGame } from './play-game.ts';

/**
 * The command line, for looking at boards and games without the pages. Node
 * runs this file as it is; there is nothing to build.
 */
const USAGE = `\
  pnpm board [<seed>]        one board, as text
  pnpm board:batch [<n>]     the report on n boards (docs/ARCHITECTURE.md)
  pnpm game [<seed>]         one game between stand-in players, turn by turn
  pnpm game:batch [<n>]      how long n such games last at each number of players
  pnpm computer [<seed>]     one game between computers, turn by turn, with what each weighed
  pnpm computer:batch [<n>]  what games between computers show, on n boards

For the first three:
  --players=<n>              how many players; 2 if not given
  --height=<hexes>           another depth than the game's for that many (Q47)

For game:batch:
  --depths[=<n>,<n>...]      compares boards of these depths, each at every number of players (Q50)

For the last two:
  --players=<n>              how many players; 2 if not given
  --imagined=<n>             how many games a computer imagines for a turn, the same on every machine
  --seconds=<s>              or how long it thinks, as in the game

For computer:batch:
  --who=<player>             who plays: computer if not given, or one of those below
  --against=<player>         one seat of the first against all others of this one, from every seat:
                             standins, computer, or the computer with other numbers of its own,
                             such as nuggetsWeighed=5,roundsAhead=6
`;

/** What was asked for, or a mistake in how it was asked. */
class UsageError extends Error {}

/** The options each command takes. */
const OPTIONS = {
  board: ['players', 'height'],
  batch: ['players', 'height'],
  game: ['players', 'height'],
  games: ['depths'],
  computer: ['players', 'imagined', 'seconds'],
  computers: ['players', 'imagined', 'seconds', 'who', 'against'],
} as const satisfies Record<string, readonly string[]>;

type Command = keyof typeof OPTIONS;

async function main([command, ...args]: readonly string[]): Promise<void> {
  if (command === undefined || !(command in OPTIONS)) throw new UsageError(`there is no command “${command ?? ''}”`);
  const options = readOptions(command as Command, args);
  const [given] = args.filter((arg) => !arg.startsWith('--'));
  const { engineering } = DEFAULT_CONFIG;
  switch (command as Command) {
    case 'board': {
      const { players, config } = playersAndDepth(options);
      return printBoard(given ?? 'digdug', players, config);
    }
    case 'batch': {
      const { players, config } = playersAndDepth(options);
      const boards = wholeNumber(given ?? String(engineering.board_checks.report_boards));
      return print(formatBoardReport(reportOnBatch(generateBatch(players, config, boards), config)));
    }
    case 'game': {
      const { players, config } = playersAndDepth(options);
      const seed = given ?? 'digdug';
      return print(gameToText(playStandInGame(seed, players, config), seed));
    }
    case 'games': {
      const games = wholeNumber(given ?? String(engineering.game_report.games));
      const depths = options.get('depths');
      if (depths === undefined) return print(formatGamesReport(DEFAULT_CONFIG, games));
      const each = depths === '' ? engineering.game_report.depths : depths.split(',').map(wholeNumber);
      return print(formatDepthsReport(DEFAULT_CONFIG, games, each));
    }
    case 'computer': {
      const { players, config } = playersAndDepth(options);
      return print(computerGameToText(given ?? 'digdug', players, thinkingTime(options), config));
    }
    case 'computers': {
      const { players, config } = playersAndDepth(options);
      const against = options.get('against');
      const who = options.get('who') ?? 'computer';
      for (const name of [who, against ?? who]) if (!isPlayer(name)) throw new UsageError(`there is no player “${name}”`);
      const batch: Batch = {
        boards: wholeNumber(given ?? String(engineering.computer_report.boards)),
        players,
        time: thinkingTime(options),
        names: against === undefined ? [who] : [who, against],
      };
      const results = await playBatch(batch, config, (done, of) => {
        if (process.stderr.isTTY) process.stderr.write(`\r${done} of ${of} games`);
      });
      if (process.stderr.isTTY) process.stderr.write('\r');
      return print(formatComputersReport(batch, results, config));
    }
  }
}

function printBoard(seed: string, players: number, config: Config): void {
  const { board, attempts } = generateBoardWithAttempts(seed, players, config);
  const gold = nuggets(board).length;
  print(`# seed ${seed} for ${players} players, ${board.width} wide and ${board.height} deep`);
  print(`# ${gold} ${gold === 1 ? 'nugget' : 'nuggets'}; made in ${attempts} ${attempts === 1 ? 'attempt' : 'attempts'}`);
  print(boardToText(board));
}

/** The options given, by name. Only `--depths` may come without a value, and is then empty. */
function readOptions(command: Command, args: readonly string[]): Map<string, string> {
  const options = new Map<string, string>();
  for (const arg of args.filter((each) => each.startsWith('--'))) {
    const [, name = '', value = ''] = /^--([^=]*)=?(.*)$/.exec(arg) ?? [];
    if (!(OPTIONS[command] as readonly string[]).includes(name)) throw new UsageError(`this command has no option ${arg}`);
    if (value === '' && name !== 'depths') throw new UsageError(`--${name} needs its value after an equals sign: --${name}=…`);
    options.set(name, value);
  }
  return options;
}

/** How many players were asked for, and the config with the depth asked for, if any. */
function playersAndDepth(options: ReadonlyMap<string, string>): { players: number; config: Config } {
  const { min, max } = DEFAULT_CONFIG.game.players;
  const players = wholeNumber(options.get('players') ?? String(min));
  if (players < min || players > max) throw new UsageError(`a game takes ${min} to ${max} players, not ${players}`);
  const height = options.get('height');
  if (height === undefined) return { players, config: DEFAULT_CONFIG };
  return { players, config: withGameValues(DEFAULT_CONFIG, { board_height: { [players]: wholeNumber(height) } }) };
}

function thinkingTime(options: ReadonlyMap<string, string>): ThinkingTime {
  const seconds = options.get('seconds');
  if (seconds === undefined) return { imagined: wholeNumber(options.get('imagined') ?? String(DEFAULT_CONFIG.engineering.computer_report.imagined)) };
  if (options.has('imagined')) throw new UsageError('a computer thinks for --seconds or for --imagined games, not both');
  if (!(Number(seconds) > 0)) throw new UsageError(`“${seconds}” is not a number of seconds above 0`);
  return { seconds: Number(seconds) };
}

function wholeNumber(text: string): number {
  if (!/^\d+$/.test(text) || Number(text) === 0) throw new UsageError(`“${text}” is not a whole number above 0`);
  return Number(text);
}

function print(text: string): void {
  process.stdout.write(text.endsWith('\n') ? text : `${text}\n`);
}

try {
  await main(process.argv.slice(2));
} catch (error) {
  // A mistake in the asking: say it in a line, without a stack trace.
  if (!(error instanceof UsageError)) throw error;
  process.stderr.write(`${error.message}\n\n${USAGE}`);
  process.exitCode = 2;
}
