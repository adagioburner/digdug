import type { RockType } from '@digdug/config';

import type { HexId } from './hex.ts';
import type { GameResult, Seat } from './state.ts';

/** Clears a hex. The rules pick the tool: `toolForDig` says which. */
export interface Dig {
  readonly type: 'dig';
  readonly hex: HexId;
}

/** Buys the tool at a spot of the market. */
export interface Buy {
  readonly type: 'buy';
  readonly spot: number;
  /** The place of the tool to get rid of when the excavator is full, and null when it has room. */
  readonly discard: number | null;
}

/** Ends the turn. With nothing done in it, it was a pass (Q37). */
export interface EndTurn {
  readonly type: 'endTurn';
}

/** Everything a player does on their turn. */
export type Action = Dig | Buy | EndTurn;

/** Something that happened, in the order it did: what a turn log is written from. */
export type GameEvent =
  /** `owner` and `tool` are whose tool dug, and its place in their excavator. */
  | { readonly type: 'dug'; readonly seat: Seat; readonly hex: HexId; readonly rock: RockType; readonly owner: Seat; readonly tool: number }
  | { readonly type: 'feePaid'; readonly from: Seat; readonly to: Seat; readonly coins: number }
  | { readonly type: 'nuggetCollected'; readonly seat: Seat; readonly hex: HexId; readonly coins: number }
  | { readonly type: 'toolDiscarded'; readonly seat: Seat; readonly tool: number; readonly rock: RockType }
  /** `tool` is the place it took in the buyer's excavator. */
  | { readonly type: 'toolBought'; readonly seat: Seat; readonly spot: number; readonly rock: RockType; readonly price: number; readonly tool: number }
  /** A tool came onto the market, as a turn ended. */
  | { readonly type: 'toolArrived'; readonly spot: number; readonly rock: RockType; readonly price: number }
  | { readonly type: 'turnEnded'; readonly seat: Seat; readonly passed: boolean }
  /** `price` is the new one. */
  | { readonly type: 'priceDropped'; readonly spot: number; readonly rock: RockType; readonly price: number }
  /** A market tool reached the price at which it is replaced. */
  | { readonly type: 'toolWithdrawn'; readonly spot: number; readonly rock: RockType }
  | { readonly type: 'turnStarted'; readonly seat: Seat; readonly turn: number }
  | ({ readonly type: 'gameEnded' } & GameResult);
