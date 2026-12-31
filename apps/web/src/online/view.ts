import { DEFAULT_CONFIG, type PictureId, PICTURES } from '@digdug/config';
import { isFree, isPerson, type JoinRequest, type NewGame, seatOf, type SetupSeat, type SetupState, type User, type UserId } from '@digdug/protocol';

import type { SeatInfo } from '../game/source.ts';
import { limitsOf, type LocalSetup, nameInSetup, newLocalSetup, thinkingSeconds, withCount } from '../setup/local.ts';
import type { SeatView, SetupView } from '../setup/view.ts';
import { REQUEST } from './gameState.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const { online_game_days } = DEFAULT_CONFIG.play;
const { game_name_max_characters } = DEFAULT_CONFIG.engineering.online;

const NOTHING: SeatView['may'] = { control: false, person: false, tools: false, thinking: false, remove: false };

/** A name and a picture for asking to join, before it was asked. */
export type Asking = Pick<JoinRequest, 'name' | 'picture'>;

/** The first thing asked for: the username, and an excavator that no person has. */
export function firstAsking({ seats }: SetupState, { username }: User): Asking {
  const free = PICTURES.find((picture) => !seats.some((seat) => isPerson(seat) && seat.picture === picture));
  return { name: username, picture: free ?? (PICTURES[0] as PictureId) };
}

/**
 * A game on the server as one person sees it (GDD §11.2): the game master
 * changes the game, their own seat and the computers; someone with a seat, that
 * seat; and anyone else, what they ask to join with.
 */
export function onlineView(setup: SetupState, user: UserId, asking: Asking): SetupView {
  const { seats, seed, board, shuffleSeats, requests } = setup;
  const master = user === setup.gameMaster.id;
  const people = seats.filter(isPerson);
  return {
    seed,
    board,
    shuffleSeats,
    fewestPlayers: Math.max(LIMITS.players.min, people.length),
    mayChangeGame: master,
    seats: seats.map((seat, place) => seatView(seat, place, setup, user, master)),
    request: seatOf(setup, user) === undefined ? requestView(requests.find((request) => request.user === user) ?? asking, people) : null,
  };
}

function seatView(seat: SetupSeat, place: number, { seats, gameMaster }: SetupState, user: UserId, master: boolean): SeatView {
  const mine = seat.user === user;
  const free = isFree(seat);
  const ownComputer = master && seat.computer;
  // A computer makes way for a person, so only people's pictures are taken from a person (Q43).
  const others = seats.filter((other) => other.id !== seat.id && (seat.computer || isPerson(other)));
  return {
    id: seat.id,
    holder: free ? 'free' : seat.computer ? 'computer' : 'person',
    called: free ? `Seat ${place + 1}` : seat.name,
    typed: seat.name,
    tag: tagOf(seat, mine, seat.user === gameMaster.id, master),
    picture: seat.picture,
    tools: isPerson(seat) || seat.tools.some((tool) => tool !== null) ? seat.tools : [],
    thinking: String(seat.thinkingSeconds),
    may: {
      control: master && !isPerson(seat),
      person: mine || ownComputer,
      tools: mine,
      thinking: ownComputer,
      remove: master && isPerson(seat) && !mine,
    },
    taken: takenBy(others),
  };
}

function tagOf(seat: SetupSeat, mine: boolean, gameMasters: boolean, master: boolean): string | null {
  if (mine) return gameMasters ? 'You, the game master' : 'You';
  if (gameMasters) return 'Game master';
  if (isFree(seat)) return master ? 'For someone who asks to join. If nobody has by the start, a computer plays it.' : 'Free, for someone who asks to join.';
  return seat.computer && !master ? `Computer, thinks ${seat.thinkingSeconds} ${seat.thinkingSeconds === 1 ? 'second' : 'seconds'} a move` : null;
}

function requestView({ name, picture }: Asking, people: readonly SetupSeat[]): SeatView {
  const holder = people.find((seat) => seat.picture === picture);
  return {
    id: REQUEST,
    holder: 'person',
    called: name,
    typed: name,
    tag: holder === undefined ? null : `${holder.name} has that excavator now. Pick another.`,
    picture,
    tools: [],
    thinking: '',
    may: { ...NOTHING, person: true },
    taken: takenBy(people),
  };
}

function takenBy(seats: readonly SetupSeat[]): Map<PictureId, string> {
  return new Map(seats.flatMap(({ picture, name }) => (picture === null ? [] : [[picture, name] as const])));
}

/** Why a request cannot be accepted yet, or null (GDD §11.2). */
export function whyNotYet({ seats }: SetupState, { picture, name }: JoinRequest): string | null {
  const holder = seats.find((seat) => isPerson(seat) && seat.picture === picture);
  if (holder !== undefined) return `${holder.name} has that excavator. ${name} has to pick another first.`;
  return seats.some(isFree) ? null : 'No seat is free. Make a computer’s seat Human, or add a player.';
}

/** The game "Play online" stores: seat 1 its creator's, the computers as they are, and every other seat free (GDD §11.2). */
export function newGameFrom(setup: LocalSetup, { username }: User): NewGame {
  const [first, ...others] = setup.seats;
  if (first === undefined) throw new RangeError('a game has a first seat');
  return {
    name: nameForGame(username),
    seed: setup.seed.trim(),
    days: online_game_days.start,
    shuffleSeats: setup.shuffleSeats,
    gameMaster: { name: first.name.trim() || username, picture: first.picture, tools: first.tools },
    others: others.map((seat) =>
      seat.computer
        ? { name: nameInSetup(setup, seat.id), picture: seat.picture, thinkingSeconds: thinkingSeconds(seat, LIMITS) ?? LIMITS.thinking_seconds.start }
        : null,
    ),
  };
}

/** "<username>'s game" (AG Q48), a username being far shorter than a game's name may be. */
function nameForGame(username: string): string {
  return `${username}’s game`.slice(0, game_name_max_characters);
}

/** What the New game button makes: the fewest seats, and a new board. */
export function freshGame(seed: string, user: User): NewGame {
  return newGameFrom(newLocalSetup(LIMITS, seed), user);
}

/** The game back on this device: the game master's seat and the computers as they are, and every other seat a person's with nothing chosen. */
export function localFrom({ seats, seed, shuffleSeats, gameMaster }: SetupState): LocalSetup {
  let setup = withCount({ seed, shuffleSeats, seats: [], nextId: 1 }, seats.length, LIMITS);
  const kept = seats.map((seat) => (seat.computer || seat.user === gameMaster.id ? seat : null));
  const taken = new Set(kept.map((seat) => seat?.picture));
  const free = PICTURES.filter((picture) => !taken.has(picture));
  setup = {
    ...setup,
    seats: setup.seats.map((blank, place) => {
      const seat = kept[place];
      if (seat == null) return { ...blank, picture: free.shift() ?? blank.picture };
      const { name, picture, computer, tools } = seat;
      return { ...blank, name, picture: picture ?? blank.picture, computer, tools, thinking: String(seat.thinkingSeconds) };
    }),
  };
  return setup;
}

/** Who sits where, once every seat is taken. */
export function infoOf({ seats }: SetupState): SeatInfo[] {
  return seats.map(({ name, picture, computer, thinkingSeconds }) => {
    if (picture === null) throw new RangeError('a seat is still free');
    return { name, picture, ...(computer && { thinkingSeconds }) };
  });
}
