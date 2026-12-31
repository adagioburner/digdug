import { type Config, type PictureId, PICTURES, type RockType } from '@digdug/config';
import { isFree, type SetupSeat, type SetupState, type UserId } from '@digdug/protocol';

import { Refusal } from './refusal.ts';

export function noTools({ game }: Config): null[] {
  return new Array<null>(game.starting_tools).fill(null);
}

export function personSeatId(user: UserId): string {
  return `person:${user}`;
}

/** A seat kept for someone who asks to join. */
export function freeSeat(number: number, config: Config): SetupSeat {
  return {
    id: `free:${number}`,
    user: null,
    computer: false,
    name: '',
    picture: null,
    thinkingSeconds: config.play.computer_thinking_seconds.start,
    tools: noTools(config),
  };
}

/** A computer's seat as it starts out: the next name of its kind, and a picture nobody holds (GDD §11.2). */
export function computerSeat(number: number, seats: readonly SetupSeat[], config: Config): SetupSeat {
  return { ...freeSeat(number, config), id: `computer:${number}`, computer: true, name: nextComputerName(seats), picture: freePicture(seats) };
}

function nextComputerName(seats: readonly SetupSeat[]): string {
  for (let n = 1; ; n++) {
    if (!seats.some(({ name }) => name === `Computer ${n}`)) return `Computer ${n}`;
  }
}

/** The first picture no seat holds. There are more pictures than seats, so there always is one (Q43). */
export function freePicture(seats: readonly SetupSeat[]): PictureId {
  const free = PICTURES.find((picture) => !seats.some((seat) => seat.picture === picture));
  if (free === undefined) throw new RangeError('every excavator picture is taken');
  return free;
}

/** Refuses a picture that one of `others` holds, and says who (GDD §11.2). */
export function notHeld(picture: PictureId, others: readonly SetupSeat[]): PictureId {
  const holder = others.find((seat) => seat.picture === picture);
  if (holder !== undefined) throw new Refusal('picture_taken', `${holder.name} has that excavator now. Pick another.`);
  return picture;
}

/**
 * Gives every computer whose picture a person holds, or a computer before it, a
 * free one (GDD §11.2, Q43). No two people ever hold one picture: `notHeld` sees to that.
 */
export function withPicturesApart(seats: readonly SetupSeat[]): SetupSeat[] {
  const settled = [...seats];
  for (const [place, seat] of settled.entries()) {
    if (!seat.computer) continue;
    const clash = settled.some((other, at) => other.picture === seat.picture && at !== place && (!other.computer || at < place));
    if (clash) settled[place] = { ...seat, picture: freePicture(settled) };
  }
  return settled;
}

/** The seat of this name, or a refusal: whoever held it has gone since the page was drawn. */
export function seatNamed({ seats }: SetupState, id: unknown): SetupSeat {
  const seat = seats.find((each) => each.id === id);
  if (seat === undefined) throw new Refusal('seat_changed', 'That seat has just changed. Look again.');
  return seat;
}

export function withSeat(state: SetupState, id: string, seat: SetupSeat): SetupState {
  return { ...state, seats: withPicturesApart(state.seats.map((each) => (each.id === id ? seat : each))) };
}

/** The same, with a seat that takes the next number for its name. */
export function withNewSeat(state: SetupState, id: string, make: (number: number) => SetupSeat): SetupState {
  return { ...withSeat(state, id, make(state.nextSeat)), nextSeat: state.nextSeat + 1 };
}

/** Everyone's tools not chosen, since they were chosen for another board (Q66). */
export function withoutTools(state: SetupState, config: Config): SetupState {
  return { ...state, seats: state.seats.map((seat) => ({ ...seat, tools: noTools(config) })) };
}

/** Every free seat a computer's, as the game starts (GDD §11.2). */
export function withComputersInFreeSeats(state: SetupState, config: Config): SetupState {
  const seats = [...state.seats];
  let { nextSeat } = state;
  for (const [place, seat] of seats.entries()) {
    if (isFree(seat)) seats[place] = computerSeat(nextSeat++, seats, config);
  }
  return { ...state, seats, nextSeat };
}

export function toolsChosen({ tools }: SetupSeat): readonly RockType[] {
  return tools.filter((tool) => tool !== null);
}
