import { type Config, type PictureId, PICTURES, type Range, type RockType } from '@digdug/config';
import type { ChosenTools } from '@digdug/protocol';

import { Refusal } from './refusal.ts';

/*
 * What a page sends may be anything at all, whatever its type says. These turn
 * each field into what it should be, or refuse it.
 */

export function textOf(value: unknown, longest: number, what: string): string {
  const text = typeof value === 'string' ? value.trim() : '';
  if (text === '') throw new Refusal('invalid', `Type ${what}.`);
  if (text.length > longest) throw new Refusal('invalid', `That is longer than ${longest} characters.`);
  return text;
}

export function wholeNumberOf(value: unknown, { min, max }: Range, what: string): number {
  if (typeof value !== 'number' || !Number.isInteger(value) || value < min || value > max) {
    throw new Refusal('invalid', `${what} is a whole number from ${min} to ${max}.`);
  }
  return value;
}

export function pictureOf(value: unknown): PictureId {
  const picture = PICTURES.find((each) => each === value);
  if (picture === undefined) throw new Refusal('invalid', 'There is no such excavator.');
  return picture;
}

/** As many tools as a player starts with, each for a rock of the game or not chosen yet. */
export function toolsOf(value: unknown, { game }: Config): ChosenTools {
  if (!Array.isArray(value) || value.length !== game.starting_tools) {
    throw new Refusal('invalid', `A player starts with ${game.starting_tools} tools.`);
  }
  return value.map((tool: unknown) => (tool === null ? null : rockOf(tool, game.rock_types)));
}

export function rockOf(value: unknown, rocks: readonly RockType[]): RockType {
  const rock = rocks.find((each) => each === value);
  if (rock === undefined) throw new Refusal('invalid', 'There is no such tool.');
  return rock;
}

export function daysOf(value: unknown, { play }: Config): number {
  const { choices } = play.online_game_days;
  if (typeof value !== 'number' || !choices.includes(value)) {
    throw new Refusal('invalid', `A game lasts ${choices.slice(0, -1).join(', ')} or ${choices.at(-1)} days.`);
  }
  return value;
}
