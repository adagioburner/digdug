import { DEFAULT_CONFIG } from '@digdug/config';
import { type GameMessage, isPerson, seatOf, type SetupState, type User } from '@digdug/protocol';
import { type ReactNode, useState } from 'react';

import { Excavator } from '../art/excavators.tsx';
import { Ask } from '../Ask.tsx';
import { Choice } from '../Choice.tsx';
import { PlayOnline } from '../setup/PlayOnline.tsx';
import { SetupScreen, StartBar } from '../setup/SetupScreen.tsx';
import { TextBox } from '../setup/TextBox.tsx';
import type { SetupChanges } from '../setup/view.ts';
import { REQUEST, type Sent } from './gameState.ts';
import { Header } from './parts.tsx';
import { useMinutes } from './useMinutes.ts';
import { type Asking, firstAsking, onlineView, whyNotYet } from './view.ts';
import { standing, timeLeft } from './words.ts';

const { choices } = DEFAULT_CONFIG.play.online_game_days;
const { typing_settles_ms, game_name_max_characters } = DEFAULT_CONFIG.engineering.online;
const DAY_MS = 86_400_000;

interface Props {
  readonly setup: SetupState;
  readonly user: User;
  readonly above: ReactNode;
  /** Sends a message, and what of which seat to show as changed already. */
  readonly onSend: (message: GameMessage, seat?: string, what?: Sent) => void;
  readonly onGames: () => void;
  readonly onCancel: () => void;
  readonly onTurnOff: () => void;
}

/** A question before something that is done to others, or that others would lose by. */
interface Question {
  readonly question: string;
  readonly words: string;
  readonly yes: string;
  readonly onYes: () => void;
}

/** An online game as it is set up, for the game master, for someone in it, or for someone who may ask to join (GDD §11.2). */
export function OnlineSetup({ setup, user, above, onSend, onGames, onCancel, onTurnOff }: Props) {
  const [own, setAsking] = useState<Asking | null>(null);
  const [question, setQuestion] = useState<Question | null>(null);
  /** Goes up when a change to the seed is called off, so that its box shows the seed there is. */
  const [calledOff, setCalledOff] = useState(0);
  const now = useMinutes();
  const master = user.id === setup.gameMaster.id;
  const mySeat = seatOf(setup, user.id);
  const request = setup.requests.find((each) => each.user === user.id);
  const asking = request ?? own ?? firstAsking(setup, user);
  const view = onlineView(setup, user.id, asking);

  /** Tools are chosen for a board, so another one clears them all (Q66). */
  const toAnotherBoard = (message: GameMessage): void => {
    if (!setup.seats.some((seat) => isPerson(seat) && seat.tools.some((tool) => tool !== null))) {
      onSend(message);
      return;
    }
    setQuestion({
      question: 'Change the board?',
      words: 'It is another board, so everyone has to choose their tools again.',
      yes: 'Change it',
      onYes: () => onSend(message),
    });
  };
  const person = (id: string, what: Partial<Asking>): void => {
    if (id === REQUEST) {
      const next = { name: asking.name, picture: asking.picture, ...what };
      if (request === undefined) setAsking(next);
      else onSend({ type: 'setup.updateRequest', ...next }, REQUEST, what);
      return;
    }
    const seat = setup.seats.find((each) => each.id === id);
    if (seat?.picture == null) return;
    onSend({ type: 'setup.updateSeat', seat: id, name: seat.name, picture: seat.picture, ...what }, id, what);
  };
  const changes: SetupChanges = {
    count: (count) => count !== setup.seats.length && toAnotherBoard({ type: 'setup.setPlayerCount', count }),
    shuffle: (on) => onSend({ type: 'setup.setShuffleSeats', on }),
    seed: (seed) => toAnotherBoard({ type: 'setup.setSeed', seed }),
    control: (seat, computer) => onSend({ type: 'setup.setSeatControl', seat, computer }),
    name: (id, name) => person(id, { name }),
    picture: (id, picture) => person(id, { picture }),
    tool: (id, place, rock) => {
      if (mySeat === undefined) return;
      const tools = mySeat.tools.map((tool, other) => (other === place ? rock : tool));
      onSend({ type: 'setup.setTools', seed: setup.seed, players: setup.seats.length, tools }, id, { tools });
    },
    thinking: (seat, seconds) => onSend({ type: 'setup.setThinkingTime', seat, seconds: Number(seconds) }),
    remove: (id) => {
      const seat = setup.seats.find((each) => each.id === id);
      const out = seat?.user;
      if (seat === undefined || out == null) return;
      setQuestion({
        question: `Take ${seat.name} out of the game?`,
        words: 'They are told, and may ask to join again.',
        yes: 'Take out',
        onYes: () => onSend({ type: 'setup.removePlayer', user: out }),
      });
    },
  };
  const othersIn = setup.requests.length > 0 || setup.seats.some((seat) => isPerson(seat) && seat.user !== user.id);
  const turnOff = (): void => {
    if (!othersIn) onTurnOff();
    else
      setQuestion({
        question: 'Stop playing online?',
        words: 'Others have asked to join or are in the game. They are told that it was cancelled.',
        yes: 'Stop',
        onYes: onTurnOff,
      });
  };

  const words = standing(setup, user.id);
  const bar = master ? (
    <StartBar words={words} button={{ words: 'Start', onTap: () => onSend({ type: 'setup.start' }), disabled: setup.seats.some((seat) => isPerson(seat) && seat.tools.includes(null)) }} />
  ) : mySeat !== undefined ? (
    <StartBar words={words} button={null} />
  ) : request !== undefined ? (
    <StartBar words={words} button={{ words: 'Withdraw', onTap: () => onSend({ type: 'setup.withdraw' }) }} />
  ) : (
    <StartBar words={words} button={{ words: 'Ask to join', onTap: () => onSend({ type: 'setup.requestJoin', ...asking }) }} />
  );

  return (
    <>
      <SetupScreen
        key={calledOff}
        view={view}
        changes={changes}
        settleMs={typing_settles_ms}
        header={
          <Header>
            <button type="button" onClick={onGames}>
              Your games
            </button>
          </Header>
        }
        above={
          <>
            {above}
            {master ? (
              <>
                <PlayOnline on onSwitch={turnOff} />
                <label className="field">
                  Name of the game
                  <TextBox
                    value={setup.name}
                    maxLength={game_name_max_characters}
                    settleMs={typing_settles_ms}
                    onText={(name) => onSend({ type: 'setup.rename', name })}
                    autoComplete="off"
                    spellCheck={false}
                  />
                </label>
                <Choice
                  legend="Days the game lasts"
                  // One it is already older than would end it at once.
                  offered={choices.filter((days) => setup.createdAt + days * DAY_MS > now)}
                  chosen={setup.days}
                  onChoose={(days) => onSend({ type: 'setup.setLifetime', days })}
                  note={`${timeLeft(setup.endsAt, now)}.`}
                />
                {setup.requests.length > 0 && <Requests setup={setup} onSend={onSend} />}
              </>
            ) : (
              <>
                <h2>{setup.name}</h2>
                <p className="note">
                  Game master: {setup.gameMaster.username} · {timeLeft(setup.endsAt, now)}
                </p>
              </>
            )}
          </>
        }
        footer={
          <footer>
            {master && (
              <button type="button" onClick={onCancel}>
                Cancel the game
              </button>
            )}
            {!master && mySeat !== undefined && (
              <button
                type="button"
                onClick={() =>
                  setQuestion({
                    question: 'Leave this game?',
                    words: 'Your seat is free for someone else then.',
                    yes: 'Leave',
                    onYes: () => onSend({ type: 'setup.leave' }),
                  })
                }
              >
                Leave the game
              </button>
            )}
          </footer>
        }
        bar={bar}
      />
      {question !== null && (
        <Ask
          question={question.question}
          no="Not now"
          yes={question.yes}
          onNo={() => {
            setQuestion(null);
            setCalledOff((times) => times + 1);
          }}
          onYes={() => {
            setQuestion(null);
            question.onYes();
          }}
        >
          <p>{question.words}</p>
        </Ask>
      )}
    </>
  );
}

/** Who asks to join, for the game master to answer. */
function Requests({ setup, onSend }: { readonly setup: SetupState; readonly onSend: Props['onSend'] }) {
  return (
    <section>
      <h2>Asking to join</h2>
      <ul className="requests">
        {setup.requests.map((request) => {
          const { user, name, picture } = request;
          const notYet = whyNotYet(setup, request);
          const answer = (accept: boolean): void => onSend({ type: 'setup.respondToJoin', user, accept });
          return (
            <li key={user}>
              <span className="picture">
                <Excavator picture={picture} width={44} />
              </span>
              <span className="name">{name}</span>
              <button type="button" aria-label={`Decline ${name}`} onClick={() => answer(false)}>
                Decline
              </button>
              <button type="button" className="main" aria-label={`Accept ${name}`} disabled={notYet !== null} onClick={() => answer(true)}>
                Accept
              </button>
              {notYet !== null && <p className="note">{notYet}</p>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
