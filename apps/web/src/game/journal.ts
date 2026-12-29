import { type GameEvent, type GameResult, roundOf, type Seat } from '@digdug/core';

import type { GameView, SeatInfo } from './source.ts';
import { aTool, capital, coins, nameOf } from './words.ts';

/** One turn in the turn log. */
export interface Entry {
  readonly turn: number;
  readonly round: number;
  readonly seat: Seat;
  /** What was done in it, a sentence or two for each thing. */
  readonly lines: readonly string[];
  /** Everyone's money after it, by seat, or null while it is being played. */
  readonly money: readonly number[] | null;
  /** Set on the turn the game ended in. */
  readonly result: GameResult | null;
}

/**
 * Every turn so far, the first one first, in the words of the written-out game
 * (golden/games) but without the hexes' places (Q52). It is written from what
 * the engine says happened, and nothing in it is worked out again.
 */
export function journal({ start, steps }: GameView, seats: readonly SeatInfo[]): Entry[] {
  const entries: Entry[] = [];
  let open = { turn: start.turn.number, round: roundOf(start), seat: start.onTurn, lines: [] as string[] };
  for (const { events, state } of steps) {
    open.lines.push(...linesOf(events, seats));
    const over = events.some(({ type }) => type === 'turnEnded') || state.result !== null;
    if (!over) continue;
    entries.push({ ...open, money: state.players.map(({ money }) => money), result: state.result });
    open = { turn: state.turn.number, round: roundOf(state), seat: state.onTurn, lines: [] };
  }
  const last = entries.at(-1);
  if (last === undefined || last.result === null) entries.push({ ...open, money: null, result: null });
  return entries;
}

function linesOf(events: readonly GameEvent[], seats: readonly SeatInfo[]): string[] {
  const lines: string[] = [];
  /** Adds to the line before: what belongs to one thing done reads as one line. */
  const goOn = (words: string): void => {
    lines.push(`${lines.pop() ?? ''}${words}`);
  };
  for (const [i, event] of events.entries()) {
    const before = events[i - 1]?.type;
    switch (event.type) {
      case 'dug':
        lines.push(`Dug ${event.rock} with ${event.owner === event.seat ? 'their own tool' : `${nameOf(seats, event.owner)}'s tool`}`);
        break;
      case 'feePaid':
        goOn(` and paid ${nameOf(seats, event.to)} ${coins(event.coins)}`);
        break;
      case 'nuggetCollected':
        lines.push(`Collected a nugget: ${coins(event.coins)}`);
        break;
      case 'toolDiscarded':
        lines.push(`Got rid of ${aTool(event.rock)}`);
        break;
      case 'toolBought':
        lines.push(`Bought the ${event.rock} tool for ${coins(event.price)}`);
        break;
      case 'toolWithdrawn':
        lines.push(`The ${event.rock} tool on the market reached 0`);
        break;
      case 'toolArrived':
        if (before === 'toolWithdrawn') goOn(`. ${capital(aTool(event.rock))} came onto the market at ${event.price}`);
        else lines.push(`${capital(aTool(event.rock))} came onto the market at ${event.price}, for one bought`);
        break;
      case 'turnEnded':
        if (event.passed) lines.push('Passed');
        break;
      case 'priceDropped':
      case 'turnStarted':
      case 'gameEnded':
        // Every price drops after every turn, and the other two are the entry's own.
        break;
    }
  }
  return lines.map((line) => `${line}.`);
}
