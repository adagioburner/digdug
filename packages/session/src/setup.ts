import type { Config } from '@digdug/config';
import type { Rng } from '@digdug/core';
import {
  type GameId,
  type GameMessage,
  isFree,
  isPerson,
  type JoinRequest,
  type NewGame,
  peopleChoosing,
  seatOf,
  type ServerMessage,
  type SetupSeat,
  type SetupState,
  stampOf,
  type StartedGame,
  type User,
  type UserId,
} from '@digdug/protocol';

import { daysOf, pictureOf, textOf, toolsOf, wholeNumberOf } from './checks.ts';
import { Refusal } from './refusal.ts';
import {
  computerSeat,
  freeSeat,
  noTools,
  notHeld,
  personSeatId,
  seatNamed,
  withComputersInFreeSeats,
  withNewSeat,
  withoutTools,
  withPicturesApart,
  withSeat,
} from './seats.ts';
import { takeBoard, takeComputerTools } from './start.ts';

export const DAY_MS = 24 * 60 * 60 * 1000;

/** What a change to a setup depends on besides the setup, passed in. */
export interface Around {
  readonly config: Config;
  readonly now: number;
  readonly chance: Rng;
}

/** What came of a message. */
export interface SetupOutcome {
  readonly setup: SetupState;
  /** What only one person is told. */
  readonly tell?: { readonly user: UserId; readonly message: ServerMessage };
  /** The game, if this message was the last it waited for. */
  readonly game?: StartedGame;
}

/** A new online game, its creator in seat 1 (GDD §11.2). */
export function createSetup(id: GameId, creator: User, asked: NewGame, { config, now }: Omit<Around, 'chance'>): SetupState {
  const { game, engineering } = config;
  const { name_max_characters, seed_max_characters } = engineering.game_page;
  if (!Array.isArray(asked?.others) || typeof asked.gameMaster !== 'object' || asked.gameMaster === null) {
    throw new Refusal('invalid', 'That is not a game.');
  }
  wholeNumberOf(asked.others.length + 1, game.players, 'The number of players');
  const days = daysOf(asked.days, config);
  const first: SetupSeat = {
    ...freeSeat(0, config),
    id: personSeatId(creator.id),
    user: creator.id,
    name: textOf(asked.gameMaster.name, name_max_characters, 'a name'),
    picture: pictureOf(asked.gameMaster.picture),
    tools: toolsOf(asked.gameMaster.tools, config),
  };
  const others = asked.others.map((seat, i): SetupSeat => {
    if (seat === null) return freeSeat(i + 1, config);
    return {
      ...freeSeat(i + 1, config),
      id: `computer:${i + 1}`,
      computer: true,
      name: textOf(seat?.name, name_max_characters, 'a name'),
      picture: pictureOf(seat.picture),
      thinkingSeconds: wholeNumberOf(seat.thinkingSeconds, config.play.computer_thinking_seconds, 'A thinking time'),
    };
  });
  return {
    id,
    name: textOf(asked.name, engineering.online.game_name_max_characters, 'a name for the game'),
    gameMaster: creator,
    createdAt: now,
    days,
    endsAt: now + days * DAY_MS,
    closedAt: null,
    phase: 'setup',
    seats: withPicturesApart([first, ...others]),
    nextSeat: others.length + 1,
    requests: [],
    shuffleSeats: asked.shuffleSeats === true,
    seed: textOf(asked.seed, seed_max_characters, 'a board'),
    stamp: stampOf(config),
    board: null,
  };
}

/**
 * Does what `by` asked, or refuses it with a sentence for them. The state it was
 * given is left as it was. Whichever of two crossing messages comes first counts,
 * and the other is refused with what happened (GDD §11.2).
 */
export function applyMessage(state: SetupState, by: UserId, message: GameMessage, around: Around): SetupOutcome {
  const { config, now, chance } = around;
  const { game, play, engineering } = config;
  const { name_max_characters, seed_max_characters } = engineering.game_page;
  const own = seatOf(state, by);
  const people = state.seats.filter(isPerson);

  if (state.phase === 'cancelled' || state.phase === 'expired') throw new Refusal('invalid', 'This game was cancelled.');
  if (state.phase === 'started') throw new Refusal('invalid', 'This game has started.');
  if (GAME_MASTERS_ALONE.has(message.type) && by !== state.gameMaster.id) {
    throw new Refusal('not_game_master', 'Only the game master can do that.');
  }
  if (state.phase === 'starting' && !WHILE_STARTING.has(message.type)) throw new Refusal('invalid', 'The game is starting.');

  switch (message.type) {
    case 'setup.requestJoin':
    case 'setup.updateRequest': {
      if (own !== undefined) throw new Refusal('request_answered', 'You have a seat in this game now. Change your name and excavator there.');
      const waits = state.requests.some(({ user }) => user === by);
      if (message.type === 'setup.updateRequest' && !waits) {
        throw new Refusal('request_answered', 'The game master has already answered your request.');
      }
      const request: JoinRequest = {
        user: by,
        name: textOf(message.name, name_max_characters, 'a name'),
        // A computer makes way for a person, so only people's pictures are taken.
        picture: notHeld(pictureOf(message.picture), people),
      };
      const requests = waits ? state.requests.map((each) => (each.user === by ? request : each)) : [...state.requests, request];
      return { setup: { ...state, requests } };
    }

    case 'setup.withdraw': {
      if (own !== undefined) throw new Refusal('request_answered', 'The game master has just accepted you. You can leave the game instead.');
      return { setup: withoutRequest(state, by) };
    }

    case 'setup.leave': {
      if (own === undefined) throw new Refusal('not_your_seat', 'You have no seat in this game.');
      if (by === state.gameMaster.id) throw new Refusal('invalid', 'The game master cannot leave. Cancel the game instead.');
      return { setup: withNewSeat(state, own.id, (number) => freeSeat(number, config)) };
    }

    case 'setup.setTools': {
      if (own === undefined) throw new Refusal('not_your_seat', 'You have no seat in this game.');
      if (message.seed !== state.seed || message.players !== state.seats.length) {
        throw new Refusal('board_changed', 'The game master has just changed the board. Choose your tools for the new one.');
      }
      return { setup: withSeat(state, own.id, { ...own, tools: toolsOf(message.tools, config) }) };
    }

    case 'setup.updateSeat': {
      const seat = seatNamed(state, message.seat);
      if (isFree(seat)) throw new Refusal('seat_changed', 'Nobody has that seat yet.');
      if (seat.computer && by !== state.gameMaster.id) throw new Refusal('not_game_master', 'Only the game master can change a computer.');
      if (!seat.computer && seat.id !== own?.id) throw new Refusal('not_your_seat', 'That is not your seat.');
      const others = (seat.computer ? state.seats : people).filter(({ id }) => id !== seat.id);
      const name = textOf(message.name, name_max_characters, 'a name');
      return { setup: withSeat(state, seat.id, { ...seat, name, picture: notHeld(pictureOf(message.picture), others) }) };
    }

    case 'setup.setPlayerCount': {
      const count = wholeNumberOf(message.count, game.players, 'The number of players');
      if (count === state.seats.length) return { setup: state };
      if (count < people.length) throw new Refusal('invalid', `${people.length} people have a seat already.`);
      const seats = [...state.seats];
      let { nextSeat } = state;
      while (seats.length < count) seats.push(freeSeat(nextSeat++, config));
      // The last seats go first, and nobody loses theirs.
      for (let place = seats.length - 1; seats.length > count; place--) {
        if (!isPerson(seats[place] as SetupSeat)) seats.splice(place, 1);
      }
      // Another number of players is another board (GDD §2).
      return { setup: withoutTools({ ...state, seats, nextSeat }, config) };
    }

    case 'setup.setSeatControl': {
      const seat = seatNamed(state, message.seat);
      if (typeof message.computer !== 'boolean') throw new Refusal('invalid', 'A seat is a person’s or a computer’s.');
      if (seat.user === state.gameMaster.id) throw new Refusal('invalid', 'You play in your own game.');
      if (isPerson(seat)) throw new Refusal('seat_changed', `${seat.name} has that seat now.`);
      if (seat.computer === message.computer) return { setup: state };
      return {
        setup: withNewSeat(state, seat.id, (number) => (message.computer ? computerSeat(number, state.seats, config) : freeSeat(number, config))),
      };
    }

    case 'setup.setThinkingTime': {
      const seat = seatNamed(state, message.seat);
      if (!seat.computer) throw new Refusal('seat_changed', 'That seat is not a computer’s.');
      const thinkingSeconds = wholeNumberOf(message.seconds, play.computer_thinking_seconds, 'A thinking time');
      return { setup: withSeat(state, seat.id, { ...seat, thinkingSeconds }) };
    }

    case 'setup.respondToJoin': {
      const request = state.requests.find(({ user }) => user === message.user);
      if (request === undefined) throw new Refusal('request_answered', 'That request is no longer there.');
      const answered = withoutRequest(state, request.user);
      if (message.accept !== true) return { setup: answered, tell: { user: request.user, message: { type: 'setup.declined' } } };
      const seat = state.seats.find(isFree);
      if (seat === undefined) throw new Refusal('game_full', 'No seat is free. Make a seat Human or add a player first.');
      const holder = people.find(({ picture }) => picture === request.picture);
      if (holder !== undefined) {
        throw new Refusal('picture_taken', `${holder.name} has the excavator that ${request.name} asked for. ${request.name} has to pick another first.`);
      }
      const { user, name, picture } = request;
      return { setup: withSeat(answered, seat.id, { ...seat, id: personSeatId(user), user, name, picture }) };
    }

    case 'setup.removePlayer': {
      const seat = state.seats.find(({ user }) => user !== null && user === message.user);
      if (seat?.user == null) throw new Refusal('seat_changed', 'They have already left.');
      if (seat.user === state.gameMaster.id) throw new Refusal('invalid', 'You play in your own game.');
      return {
        setup: withNewSeat(state, seat.id, (number) => freeSeat(number, config)),
        tell: { user: seat.user, message: { type: 'setup.removed' } },
      };
    }

    case 'setup.setSeed': {
      const seed = textOf(message.seed, seed_max_characters, 'a board');
      return { setup: seed === state.seed ? state : withoutTools({ ...state, seed }, config) };
    }

    case 'setup.rename':
      return { setup: { ...state, name: textOf(message.name, engineering.online.game_name_max_characters, 'a name for the game') } };

    case 'setup.setLifetime': {
      const days = daysOf(message.days, config);
      const endsAt = state.createdAt + days * DAY_MS;
      if (endsAt <= now) throw new Refusal('invalid', 'This game is already older than that.');
      return { setup: { ...state, days, endsAt } };
    }

    case 'setup.setShuffleSeats':
      return { setup: { ...state, shuffleSeats: message.on === true } };

    case 'setup.cancel':
      return { setup: { ...state, phase: 'cancelled', requests: [], closedAt: now } };

    case 'setup.start': {
      const choosing = peopleChoosing(state);
      if (choosing.length > 0) {
        throw new Refusal('invalid', `Still to choose tools: ${choosing.map(({ name }) => name).join(', ')}.`);
      }
      const full = withComputersInFreeSeats(state, config);
      const seats = state.shuffleSeats ? chance.shuffle(full.seats) : full.seats;
      return { setup: { ...full, seats, phase: 'starting' } };
    }

    case 'gm.board':
      return takeBoard(state, message, around);

    case 'gm.computerTools':
      return takeComputerTools(state, message, around);
  }
}

const GAME_MASTERS_ALONE: ReadonlySet<GameMessage['type']> = new Set<GameMessage['type']>([
  'setup.setPlayerCount',
  'setup.setSeatControl',
  'setup.setThinkingTime',
  'setup.respondToJoin',
  'setup.removePlayer',
  'setup.setSeed',
  'setup.rename',
  'setup.setLifetime',
  'setup.setShuffleSeats',
  'setup.cancel',
  'setup.start',
  'gm.board',
  'gm.computerTools',
]);

/** After Start only the game master's page has something to do, and the game can still be cancelled. */
const WHILE_STARTING: ReadonlySet<GameMessage['type']> = new Set<GameMessage['type']>(['gm.board', 'gm.computerTools', 'setup.cancel']);

function withoutRequest(state: SetupState, user: UserId): SetupState {
  return { ...state, requests: state.requests.filter((request) => request.user !== user) };
}

/** A game whose time ran out before it started (GDD §11.4). */
export function expire(state: SetupState, now: number): SetupState {
  return { ...state, phase: 'expired', requests: [], closedAt: now };
}

/**
 * A setup from before the site was updated, brought up to date: its seed may give
 * another board now, so tools are chosen again, and a start that was on its way
 * is asked for again.
 */
export function upToDate(state: SetupState, config: Config): SetupState {
  const stamp = stampOf(config);
  if (state.stamp === stamp || (state.phase !== 'setup' && state.phase !== 'starting')) return state;
  const seats = state.seats.map((seat) => ({ ...seat, tools: noTools(config) }));
  return { ...state, stamp, seats, phase: 'setup', board: null };
}
