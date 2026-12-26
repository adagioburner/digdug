import { formatBoardReport, generateBatch, generateBoardWithAttempts, reportOnBatch } from '@digdug/boardgen';
import { type Config, DEFAULT_CONFIG, withGameValues } from '@digdug/config';
import { boardToText, nuggets } from '@digdug/core';

import { gameToText } from './game-text.ts';
import { formatDepthsReport, formatGamesReport } from './games-report.ts';
import { playStandInGame } from './play-game.ts';
import { STAND_INS, type StandIn } from './standin.ts';

/**
 * The command line, for looking at boards and games without the pages. Node
 * runs this file as it is; there is nothing to build.
 */
const USAGE = `\
  pnpm board [<seed>]        one board, as text
  pnpm board:batch [<n>]     the report on n boards (docs/ARCHITECTURE.md)
  pnpm game [<seed>]         one game between stand-in players, turn by turn
  pnpm game:batch [<n>]      how long n such games last at each number of players

For the first three:
  --players=<n>              how many players; 2 if not given
  --height=<hexes>           another depth than the game's for that many (Q47)

For a game:
  --standin=<kind>           uses-all, who use each other's tools where it pays, or own-only

For game:batch:
  --depths[=<n>,<n>...]      compares boards of these depths, in hexes for each player (Q48)
`;

/** What was asked for, or a mistake in how it was asked. */
class UsageError extends Error {}

/** The options each command takes. */
const OPTIONS = {
  board: ['players', 'height'],
  batch: ['players', 'height'],
  game: ['players', 'height', 'standin'],
  games: ['depths'],
} as const satisfies Record<string, readonly string[]>;

type Command = keyof typeof OPTIONS;

function main([command, ...args]: readonly string[]): void {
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
      const kind = standIn(options.get('standin') ?? STAND_INS[0]);
      return print(gameToText(playStandInGame(seed, players, config, kind), seed, kind));
    }
    case 'games': {
      const games = wholeNumber(given ?? String(engineering.game_report.games));
      const depths = options.get('depths');
      if (depths === undefined) return print(formatGamesReport(DEFAULT_CONFIG, games));
      const each = depths === '' ? engineering.game_report.depths_per_player : depths.split(',').map(wholeNumber);
      return print(formatDepthsReport(DEFAULT_CONFIG, games, each));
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

function standIn(kind: string): StandIn {
  const found = STAND_INS.find((each) => each === kind);
  if (found === undefined) throw new UsageError(`there is no stand-in “${kind}”, only ${STAND_INS.join(' and ')}`);
  return found;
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
