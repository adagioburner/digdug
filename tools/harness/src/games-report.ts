import type { Config, Range } from '@digdug/config';
import { withGameValues } from '@digdug/config';
import { isNugget, richest, roundOf, type Seed } from '@digdug/core';

import { IN_WORDS } from './game-text.ts';
import { type PlayedGame, playStandInGame } from './play-game.ts';
import { STAND_INS, type StandIn } from './standin.ts';

/** The seeds of a batch of games: `game-1`, `game-2` and so on. */
export function gameSeed(i: number): Seed {
  return `game-${i}`;
}

/** What is counted over a batch of games of one kind. Averages are over the games, or the players in them. */
export interface GamesMeasure {
  readonly players: number;
  /** Hexes in each column of their boards. */
  readonly depth: number;
  /** How many rounds each game lasted, the shortest first. */
  readonly rounds: readonly number[];
  /** How many turns a game lasted, all players' together, on average. */
  readonly turns: number;
  /** Games that ended by everyone passing. */
  readonly passedOut: number;
  /** Nuggets left on the board in those, on average. */
  readonly leftBehind: number;
  readonly nuggetsPerTurn: number;
  readonly boughtPerPlayer: number;
  readonly winnersMoney: number;
  readonly lastPlayersMoney: number;
  /** For each seat, the games it won. A shared win counts for each winner. */
  readonly wins: readonly number[];
}

export function measureGames(players: number, config: Config, kind: StandIn, games: number): GamesMeasure {
  const played = Array.from({ length: games }, (_, i) => summary(playStandInGame(gameSeed(i + 1), players, config, kind)));
  const passedOut = played.filter(({ reason }) => reason === 'everyone passed');
  return {
    players,
    depth: config.game.board_height[players] as number,
    rounds: played.map(({ rounds }) => rounds).sort((a, b) => a - b),
    turns: average(played.map(({ turns }) => turns)),
    passedOut: passedOut.length,
    leftBehind: average(passedOut.map(({ left }) => left)),
    nuggetsPerTurn: sum(played.map(({ collected }) => collected)) / sum(played.map(({ turns }) => turns)),
    boughtPerPlayer: average(played.map(({ bought }) => bought / players)),
    winnersMoney: average(played.map(({ money }) => Math.max(...money))),
    lastPlayersMoney: average(played.map(({ money }) => Math.min(...money))),
    wins: Array.from({ length: players }, (_, seat) => played.filter(({ winners }) => winners.includes(seat)).length),
  };
}

/** The numbers of one game, so that a batch does not hold every state of every game. */
function summary({ steps, end }: PlayedGame) {
  return {
    rounds: roundOf(end),
    turns: end.turn.number,
    reason: end.result?.reason,
    left: end.nuggetsLeft,
    collected: end.board.cells.filter((_, hex) => isNugget(end.board, hex) && end.empty[hex]).length,
    bought: steps.filter(({ action }) => action.type === 'buy').length,
    money: end.players.map(({ money }) => money),
    winners: richest(end.players),
  };
}

/** Every number of players the game takes. */
function everyNumberOfPlayers({ game }: Config): number[] {
  return Array.from({ length: game.players.max - game.players.min + 1 }, (_, i) => game.players.min + i);
}

/** The report on the game's own boards, for every number of players and both kinds of stand-in. */
export function formatGamesReport(config: Config, games: number): string {
  const { rounds } = config.game;
  return [
    `${count(games, 'game')} at each number of players, ${seeds(games)}, on boards as deep as the game's own.`,
    ...explanation(config),
    ...STAND_INS.flatMap((kind) => {
      const measures = everyNumberOfPlayers(config).map((players) => measureGames(players, config, kind, games));
      return [
        '',
        `Stand-ins ${IN_WORDS[kind]}:`,
        '',
        table(
          ['players', 'board', 'turns', 'rounds', '10th to 90th', inWords(rounds), 'all passed', 'left then', 'nuggets a turn', 'tools bought', 'coins, first', 'and last'],
          measures.map((m) => [
            String(m.players),
            `${m.depth} deep`,
            m.turns.toFixed(1),
            average(m.rounds).toFixed(1),
            `${percentile(m.rounds, 0.1)} to ${percentile(m.rounds, 0.9)}`,
            percent(within(m.rounds, rounds), games),
            percent(m.passedOut, games),
            m.passedOut === 0 ? '-' : m.leftBehind.toFixed(1),
            m.nuggetsPerTurn.toFixed(2),
            m.boughtPerPlayer.toFixed(1),
            m.winnersMoney.toFixed(0),
            m.lastPlayersMoney.toFixed(0),
          ]),
        ),
        '',
        'Games won by each seat, from the first to play, a shared win counting for each winner:',
        ...measures.map((m) => `  ${m.players} players: ${m.wins.map((wins) => percent(wins, games)).join(', ')}`),
      ];
    }),
    '',
  ].join('\n');
}

/** How many rounds a game lasts on boards of these depths, each at every number of players (Q48). */
export function formatDepthsReport(config: Config, games: number, depths: readonly number[]): string {
  const each = everyNumberOfPlayers(config);
  return [
    `Rounds a game lasts, on average over ${count(games, 'game')} (${seeds(games)}), and how many of the games lasted ${inWords(config.game.rounds)}.`,
    ...explanation(config),
    ...STAND_INS.flatMap((kind) => [
      '',
      `Stand-ins ${IN_WORDS[kind]}:`,
      '',
      table(
        ['hexes deep', ...each.map((players) => `${players} players`)],
        depths.map((depth) => [
          String(depth),
          ...each.map((players) => {
            const deep = withGameValues(config, { board_height: { [players]: depth } });
            const { rounds } = measureGames(players, deep, kind, games);
            return `${average(rounds).toFixed(1)} (${percent(within(rounds, config.game.rounds), games)})`;
          }),
        ]),
      ),
    ]),
    '',
  ].join('\n');
}

function explanation({ game }: Config): string[] {
  return [
    'The players are stand-ins that follow a fixed rule: neither people nor the computer player (docs/ARCHITECTURE.md).',
    `Andrei's aim is ${inWords(game.rounds)} rounds (Q13), and fewer with 5 or 6 players, how many is not decided (Q48, Q49).`,
  ];
}

function inWords({ min, max }: Range): string {
  return `${min} to ${max}`;
}

function seeds(games: number): string {
  return games === 1 ? `seed ${gameSeed(1)}` : `seeds ${gameSeed(1)} to ${gameSeed(games)}`;
}

/** Rows of text under their headings, each column as wide as it needs. */
function table(headings: readonly string[], rows: readonly (readonly string[])[]): string {
  const widths = headings.map((heading, i) => Math.max(heading.length, ...rows.map((row) => (row[i] as string).length)));
  return [headings, ...rows].map((row) => row.map((cell, i) => cell.padStart(widths[i] as number)).join('   ')).join('\n');
}

function within(rounds: readonly number[], { min, max }: Range): number {
  return rounds.filter((count) => count >= min && count <= max).length;
}

/** The value that a share of the sorted values lies below. */
function percentile(sorted: readonly number[], share: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] as number;
}

function average(values: readonly number[]): number {
  return values.length === 0 ? 0 : sum(values) / values.length;
}

function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

function percent(part: number, of: number): string {
  return `${Math.round((100 * part) / of)}%`;
}

function count(things: number, what: string): string {
  return `${things} ${what}${things === 1 ? '' : 's'}`;
}
