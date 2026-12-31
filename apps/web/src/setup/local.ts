import type { Config, Range, RockType } from '@digdug/config';

import { type PictureId, PICTURES } from '../art/excavators.tsx';
import { attempt, type Store } from '../game/kept.ts';
import type { Draw } from '../random.ts';
import type { SetupView } from './view.ts';

/** A seat as it is being set up (GDD §11.2). */
export interface LocalSeat {
  /** Never given to another seat, so that a seat stays itself as others come and go. */
  readonly id: number;
  /** As typed. Left empty, the seat is "Player 1" and so on. */
  readonly name: string;
  /** One each: no two seats hold the same (Q30). */
  readonly picture: PictureId;
  /** One for each starting tool, null while it is not chosen (Q35, Q53). A computer chooses its own as the game starts. */
  readonly tools: readonly (RockType | null)[];
  /** Whether the computer plays it. Switching it back and forth changes nothing else of the seat (GDD §11.7). */
  readonly computer: boolean;
  /** Seconds it thinks for a move if the computer plays it, as typed. */
  readonly thinking: string;
}

/** A game on this device before it starts. */
export interface LocalSetup {
  /** The board's. */
  readonly seed: string;
  /** In the order they are set up, which is the turn order unless they are shuffled (GDD §11.1). */
  readonly seats: readonly LocalSeat[];
  readonly nextId: number;
  readonly shuffleSeats: boolean;
}

/** What a setup is held to, read from the config in one place. */
export interface SetupLimits {
  readonly players: Range;
  readonly starting_tools: number;
  readonly thinking_seconds: Range & { readonly start: number };
}

export function limitsOf({ game, play }: Config): SetupLimits {
  return { players: game.players, starting_tools: game.starting_tools, thinking_seconds: play.computer_thinking_seconds };
}

/** A new game: the fewest seats, or those of the last game, with no tool chosen. */
export function newLocalSetup(limits: SetupLimits, seed: string, last: LastSeats | null = null): LocalSetup {
  const empty: LocalSetup = { seed, seats: [], nextId: 1, shuffleSeats: last?.shuffleSeats ?? false };
  const setup = withCount(empty, last?.seats.length ?? limits.players.min, limits);
  if (last === null) return setup;
  return { ...setup, seats: setup.seats.map((seat, i) => ({ ...seat, ...last.seats[i] })) };
}

/** As many seats as asked for, within the limits. New ones come last, and the last ones go first. */
export function withCount(setup: LocalSetup, count: number, { players, starting_tools, thinking_seconds }: SetupLimits): LocalSetup {
  const wanted = Math.min(players.max, Math.max(players.min, count));
  const seats = setup.seats.slice(0, wanted);
  let { nextId } = setup;
  while (seats.length < wanted) {
    seats.push({
      id: nextId++,
      name: '',
      picture: freePicture(seats),
      tools: new Array<null>(starting_tools).fill(null),
      computer: false,
      thinking: String(thinking_seconds.start),
    });
  }
  return { ...setup, seats, nextId };
}

/** The first picture no seat holds. There are more pictures than seats, so there always is one (Q43). */
function freePicture(seats: readonly LocalSeat[]): PictureId {
  const free = PICTURES.find((picture) => holderOf(seats, picture) === undefined);
  if (free === undefined) throw new RangeError('every excavator picture is taken');
  return free;
}

/** The seat that holds a picture. */
export function holderOf(seats: readonly LocalSeat[], picture: PictureId): LocalSeat | undefined {
  return seats.find((seat) => seat.picture === picture);
}

export function withName(setup: LocalSetup, id: number, name: string): LocalSetup {
  return withSeat(setup, id, { name });
}

/** A picture that another seat holds cannot be taken (GDD §11.2): the setup stays as it was. */
export function withPicture(setup: LocalSetup, id: number, picture: PictureId): LocalSetup {
  return holderOf(setup.seats, picture) === undefined ? withSeat(setup, id, { picture }) : setup;
}

/** Any rock, whatever the seat's other tool or anyone else has (Q9, Q11). */
export function withTool(setup: LocalSetup, id: number, place: number, rock: RockType): LocalSetup {
  const seat = setup.seats.find((each) => each.id === id);
  return seat === undefined ? setup : withSeat(setup, id, { tools: seat.tools.map((tool, i) => (i === place ? rock : tool)) });
}

export function withComputer(setup: LocalSetup, id: number, computer: boolean): LocalSetup {
  return withSeat(setup, id, { computer });
}

export function withThinking(setup: LocalSetup, id: number, thinking: string): LocalSetup {
  return withSeat(setup, id, { thinking });
}

function withSeat(setup: LocalSetup, id: number, changes: Partial<LocalSeat>): LocalSetup {
  return { ...setup, seats: setup.seats.map((seat) => (seat.id === id ? { ...seat, ...changes } : seat)) };
}

/** What a seat is called: the name typed, or its place. */
export function nameInSetup({ seats }: LocalSetup, id: number): string {
  const place = seats.findIndex((seat) => seat.id === id);
  return seats[place]?.name.trim() || `Player ${place + 1}`;
}

/** The people who still have a tool to choose. The game can start once there are none (Q53). */
export function stillChoosing({ seats }: LocalSetup): LocalSeat[] {
  return seats.filter(({ computer, tools }) => !computer && tools.includes(null));
}

/** The seconds typed for a computer, or null if they are not a whole number within the limits. */
export function secondsIn(typed: string, { thinking_seconds: { min, max } }: SetupLimits): number | null {
  const seconds = /^\d+$/.test(typed) ? Number(typed) : NaN;
  return seconds >= min && seconds <= max ? seconds : null;
}

export function thinkingSeconds({ thinking }: LocalSeat, limits: SetupLimits): number | null {
  return secondsIn(thinking, limits);
}

/** The computers with no thinking time they can keep to. The game can start once there are none. */
export function withoutThinkingTime({ seats }: LocalSetup, limits: SetupLimits): LocalSeat[] {
  return seats.filter((seat) => seat.computer && thinkingSeconds(seat, limits) === null);
}

/** The seats in turn order: as set, or drawn at random with "Shuffle seats" on (GDD §11.1). */
export function startingOrder({ seats, shuffleSeats }: LocalSetup, draw: Draw): LocalSeat[] {
  const order = [...seats];
  if (!shuffleSeats) return order;
  for (let last = order.length - 1; last > 0; last--) {
    const other = draw(last + 1);
    [order[last], order[other]] = [order[other] as LocalSeat, order[last] as LocalSeat];
  }
  return order;
}

/** The setup as the setup screen shows it: everything can be changed, by whoever holds the device. */
export function localView(setup: LocalSetup, { players }: SetupLimits): SetupView {
  const { seed, shuffleSeats, seats } = setup;
  return {
    seed,
    shuffleSeats,
    board: null,
    fewestPlayers: players.min,
    mayChangeGame: true,
    request: null,
    seats: seats.map(({ id, name, picture, tools, computer, thinking }) => ({
      id: String(id),
      holder: computer ? 'computer' : 'person',
      called: nameInSetup(setup, id),
      typed: name,
      tag: null,
      picture,
      tools: computer ? [] : tools,
      thinking,
      may: { control: true, person: true, tools: !computer, thinking: computer, remove: false },
      taken: new Map(seats.filter((other) => other.id !== id).map((other) => [other.picture, nameInSetup(setup, other.id)])),
    })),
  };
}

/** What the next New game opens with: the seats as they were set for this one, not as they were drawn. */
export interface LastSeats {
  readonly shuffleSeats: boolean;
  readonly seats: readonly RememberedSeat[];
}

/** Whether a computer plays it was not kept before there were computers: such a seat is a person's. */
type RememberedSeat = Pick<LocalSeat, 'name' | 'picture'> & Partial<Pick<LocalSeat, 'computer' | 'thinking'>>;

const KEY = 'digdug.seats.1';

export function keepSeats(store: Store, { shuffleSeats, seats }: LocalSetup): void {
  const last: LastSeats = { shuffleSeats, seats: seats.map(({ name, picture, computer, thinking }) => ({ name, picture, computer, thinking })) };
  attempt(() => store.setItem(KEY, JSON.stringify(last)));
}

export function readSeats(store: Store): LastSeats | null {
  return attempt(() => JSON.parse(store.getItem(KEY) ?? 'null') as LastSeats | null);
}
