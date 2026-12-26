import type { RockType } from '@digdug/config';
import {
  type Board,
  boardToText,
  colOf,
  createGame,
  type GameEvent,
  type GameState,
  type HexId,
  nuggets,
  type Player,
  positionToText,
  roundOf,
  rowOf,
  type Seat,
  type Seed,
} from '@digdug/core';

import type { PlayedGame } from './play-game.ts';
import type { StandIn } from './standin.ts';

/** What the stand-ins are called, by seat: names only so that a game can be read. */
const NAMES = ['Ann', 'Ben', 'Cat', 'Dan', 'Eve', 'Fay'] as const;

/** How the two kinds are described. */
export const IN_WORDS: Readonly<Record<StandIn, string>> = {
  'uses-all': "that use each other's tools where it pays",
  'own-only': 'that dig with their own tools only',
};

/**
 * A whole game in words, turn by turn, so that every rule and every coin can be
 * checked by reading. It is written from the events alone, as a turn log on the
 * screen will be; only the line that ends a turn is read off the game itself.
 */
export function gameToText(game: PlayedGame, seed: Seed, kind: StandIn): string {
  const { setup, steps, end } = game;
  const { board } = setup;
  const start = createGame(setup);
  const players = start.players.length;
  const gold = nuggets(board).length;

  const lines: string[] = [
    `# The game for the seed "${seed}" and ${players} players, played by stand-ins ${IN_WORDS[kind]}.`,
    `# ${howItEnded(end)} ${end.players.map(({ money }, seat) => `${name(seat)} ${money}`).join(', ')}: ${whoWon(end)}.`,
    '# c4 r3 is the third hex from the top of the fourth column. docs/ARCHITECTURE.md says how to read a board.',
    '',
    `The board, ${board.width} wide and ${board.height} deep, with ${gold} ${gold === 1 ? 'nugget' : 'nuggets'}:`,
    '',
    boardToText(board),
    ...start.players.map(({ money, tools }, seat) => `${name(seat)} starts with ${coins(money)} and tools for ${rocksOf(tools)}.`),
    `The market: ${marketOf(start)}.`,
    ...turnHeading(1, 0, players),
  ];
  for (const { events, state } of steps) {
    lines.push(...eventsToText(events, board));
    // Between two turns stands what everyone has by then.
    if (events.some(({ type }) => type === 'turnStarted')) {
      lines.push(`  ${standing(state)} The market: ${marketOf(state)}.`, ...turnHeading(state.turn.number, state.onTurn, players));
    }
  }
  lines.push(
    '',
    howItEnded(end),
    ...end.players.map(({ money, tools }, seat) => `${name(seat)} has ${coins(money)}, and tools for ${rocksOf(tools)}.`),
    `${whoWon(end)}.`,
    '',
    'The board as it was left:',
    '',
    positionToText(end).trimEnd(),
    '',
  );
  return lines.join('\n');
}

/** What happened in one step, a line for each thing a reader has to follow. */
function eventsToText(events: readonly GameEvent[], board: Board): string[] {
  const place = (hex: HexId): string => `c${colOf(board, hex) + 1} r${rowOf(board, hex) + 1}`;
  const lines: string[] = [];
  /** Adds to the line before: what belongs to one move reads as one sentence. */
  const goOn = (words: string): void => {
    lines.push(`${lines.pop() ?? ''}${words}`);
  };
  for (const event of events) {
    switch (event.type) {
      case 'dug': {
        const whose = event.owner === event.seat ? `${a(event.rock)} tool of their own` : `${name(event.owner)}'s ${event.rock} tool`;
        lines.push(`  digs ${place(event.hex)}, ${event.rock}, with ${whose}`);
        break;
      }
      case 'feePaid':
        goOn(`, and pays ${name(event.to)} ${coins(event.coins)}`);
        break;
      case 'nuggetCollected':
        lines.push(`  collects the nugget at ${place(event.hex)}: ${coins(event.coins)}`);
        break;
      case 'toolDiscarded':
        lines.push(`  gets rid of ${a(event.rock)} tool`);
        break;
      case 'toolBought':
        lines.push(`  buys the ${event.rock} tool for ${coins(event.price)}`);
        break;
      case 'toolArrived':
        goOn(`; ${a(event.rock)} tool comes onto the market at ${event.price}`);
        break;
      case 'turnEnded':
        lines.push(event.passed ? '  passes' : '  ends the turn');
        break;
      case 'toolWithdrawn':
        lines.push(`  the ${event.rock} tool on the market reaches 0`);
        break;
      case 'priceDropped':
      case 'turnStarted':
      case 'gameEnded':
        // Told after the turn: every price, whose turn is next, and how the game ended.
        break;
    }
  }
  return lines;
}

/** The lines that open a turn, and a round before its first. */
function turnHeading(turn: number, seat: Seat, players: number): string[] {
  const round = (turn - 1) % players === 0 ? ['', `Round ${(turn - 1) / players + 1}`] : [];
  return [...round, '', `Turn ${turn}: ${name(seat)}`];
}

function howItEnded(end: GameState): string {
  const last = end.result?.reason === 'last nugget' ? 'the last nugget was collected' : 'every player in a row passed';
  return `It ended in round ${roundOf(end)}, on turn ${end.turn.number}, when ${last}.`;
}

function whoWon({ result }: GameState): string {
  const winners = (result?.winners ?? []).map(name);
  return winners.length === 1 ? `${winners[0]} wins` : `${listed(winners)} share the victory`;
}

function standing({ players }: GameState): string {
  return `${players.map(({ money }, seat) => `${name(seat)} ${money}`).join(', ')}.`;
}

function marketOf({ market }: GameState): string {
  return market.map(({ rock, price }) => `${rock} ${price}`).join(', ');
}

function rocksOf(tools: Player['tools']): string {
  return tools.length === 0 ? 'nothing' : listed(tools.map(({ rock }) => rock));
}

function name(seat: Seat): string {
  return NAMES[seat] ?? `Seat ${seat + 1}`;
}

function coins(count: number): string {
  return `${count} ${count === 1 ? 'coin' : 'coins'}`;
}

function a(rock: RockType): string {
  return `${/^[aeiou]/.test(rock) ? 'an' : 'a'} ${rock}`;
}

function listed(words: readonly string[]): string {
  return words.length > 1 ? `${words.slice(0, -1).join(', ')} and ${words.at(-1)}` : words.join('');
}
