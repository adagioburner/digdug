import type { Config } from '@digdug/config';
import { withGameValues } from '@digdug/config';
import { createGame, isNugget, richest, roundOf, type Seed } from '@digdug/core';

import { isBlocked } from './blocked.ts';
import { type PlayedGame, playStandInGame } from './play-game.ts';

/** The seeds of a batch of games: `game-1`, `game-2` and so on. */
export function gameSeed(i: number): Seed {
  return `game-${i}`;
}

/** What is counted over a batch of games. Averages are over the games, or the players in them. */
export interface GamesMeasure {
  readonly players: number;
  /** Hexes in each column of their boards. */
  readonly depth: number;
  /** How many turns each game lasted, all players' together, the shortest first. */
  readonly turns: readonly number[];
  /** How many rounds a game lasted, on average. */
  readonly rounds: number;
  /** Games with a turn that began with no nugget in reach of any tool there was (Q62). */
  readonly blocked: number;
  /** The share of all turns that began so. */
  readonly turnsBlocked: number;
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

export function measureGames(players: number, config: Config, games: number): GamesMeasure {
  return measure(players, config, Array.from({ length: games }, (_, i) => summary(playStandInGame(gameSeed(i + 1), players, config))));
}

/** Counts over games that were played at one number of players. */
export function measure(players: number, config: Config, played: readonly GameSummary[]): GamesMeasure {
  const passedOut = played.filter(({ reason }) => reason === 'everyone passed');
  return {
    players,
    depth: config.game.board_height[players] as number,
    turns: played.map(({ turns }) => turns).sort((a, b) => a - b),
    rounds: average(played.map(({ rounds }) => rounds)),
    blocked: played.filter(({ blocked }) => blocked > 0).length,
    turnsBlocked: sum(played.map(({ blocked }) => blocked)) / sum(played.map(({ turns }) => turns)),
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
export type GameSummary = ReturnType<typeof summary>;

export function summary({ setup, steps, end }: PlayedGame) {
  // The game as each turn began: at the start, and after every turn that ended without ending the game.
  const turnStarts = [createGame(setup), ...steps.filter(({ action }) => action.type === 'endTurn').map(({ state }) => state)];
  return {
    rounds: roundOf(end),
    turns: end.turn.number,
    blocked: turnStarts.filter((state) => state.result === null && isBlocked(state)).length,
    reason: end.result?.reason,
    left: end.nuggetsLeft,
    collected: end.board.cells.filter((_, hex) => isNugget(end.board, hex) && end.empty[hex]).length,
    bought: steps.filter(({ action }) => action.type === 'buy').length,
    money: end.players.map(({ money }) => money),
    winners: richest(end.players),
  };
}

/** Every number of players the game takes. */
export function everyNumberOfPlayers({ game }: Config): number[] {
  return Array.from({ length: game.players.max - game.players.min + 1 }, (_, i) => game.players.min + i);
}

/** The report on the game's own boards, for every number of players. */
export function formatGamesReport(config: Config, games: number): string {
  const measures = everyNumberOfPlayers(config).map((players) => measureGames(players, config, games));
  return [
    `${count(games, 'game')} at each number of players, ${seeds(games)}, on boards as deep as the game's own.`,
    ...explanation(config),
    'Blocked is a turn that begins with no nugget in reach of any tool, in an excavator or on the market, however many turns it',
    'takes: the games with such a turn, and how many of all turns are (Q62).',
    '',
    table(
      ['players', 'board', 'turns', '10th to 90th', 'rounds', 'blocked', 'of turns', 'all passed', 'left then', 'nuggets a turn', 'tools bought', 'coins, first', 'and last'],
      measures.map((m) => [
        String(m.players),
        `${m.depth} deep`,
        average(m.turns).toFixed(1),
        `${percentile(m.turns, 0.1)} to ${percentile(m.turns, 0.9)}`,
        m.rounds.toFixed(1),
        percent(m.blocked, games),
        `${(100 * m.turnsBlocked).toFixed(1)}%`,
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
    '',
  ].join('\n');
}

/** How many turns a game lasts on boards of these depths, each at every number of players (Q50). */
export function formatDepthsReport(config: Config, games: number, depths: readonly number[]): string {
  const each = everyNumberOfPlayers(config);
  return [
    `Turns a game lasts, on average over ${count(games, 'game')} (${seeds(games)}).`,
    ...explanation(config),
    '',
    table(
      ['hexes deep', ...each.map((players) => `${players} players`)],
      depths.map((depth) => [
        String(depth),
        ...each.map((players) => {
          const deep = withGameValues(config, { board_height: { [players]: depth } });
          return average(measureGames(players, deep, games).turns).toFixed(1);
        }),
      ]),
    ),
    '',
  ].join('\n');
}

function explanation({ game: { turns, players } }: Config): string[] {
  return [
    "The players are stand-ins that follow a fixed rule and use each other's tools where it pays. They are neither people nor the",
    'computer player (docs/ARCHITECTURE.md).',
    `Andrei's aim is about ${turns.min} turns with ${players.min} players, up to about ${turns.max} with ${players.max} (Q49).`,
  ];
}

export function seeds(games: number): string {
  return games === 1 ? `seed ${gameSeed(1)}` : `seeds ${gameSeed(1)} to ${gameSeed(games)}`;
}

/** Rows of text under their headings, each column as wide as it needs. */
export function table(headings: readonly string[], rows: readonly (readonly string[])[]): string {
  const widths = headings.map((heading, i) => Math.max(heading.length, ...rows.map((row) => (row[i] as string).length)));
  return [headings, ...rows].map((row) => row.map((cell, i) => cell.padStart(widths[i] as number)).join('   ')).join('\n');
}

/** The value that a share of the sorted values lies below. */
export function percentile(sorted: readonly number[], share: number): number {
  return sorted[Math.min(sorted.length - 1, Math.floor(share * sorted.length))] as number;
}

export function average(values: readonly number[]): number {
  return values.length === 0 ? 0 : sum(values) / values.length;
}

export function sum(values: readonly number[]): number {
  return values.reduce((total, value) => total + value, 0);
}

export function percent(part: number, of: number): string {
  return `${Math.round((100 * part) / of)}%`;
}

export function count(things: number, what: string): string {
  return `${things} ${what}${things === 1 ? '' : 's'}`;
}
