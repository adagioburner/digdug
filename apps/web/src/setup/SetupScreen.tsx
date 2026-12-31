import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, ROCK_TYPES, type RockType } from '@digdug/config';
import { useDeferredValue, useMemo, useState } from 'react';

import { Excavator, nameOfPicture, type PictureId, PICTURES } from '../art/excavators.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { BoardKey, Swatch } from '../board/Swatch.tsx';
import { Choice } from '../Choice.tsx';
import { listed } from '../game/words.ts';
import { Build } from '../pages/Numbers.tsx';
import { BOARD_PAGE } from '../pages/settings.ts';
import { anotherSeed } from '../random.ts';
import {
  holderOf,
  limitsOf,
  type LocalSeat,
  type LocalSetup,
  nameInSetup,
  stillChoosing,
  thinkingSeconds,
  withComputer,
  withCount,
  withName,
  withoutThinkingTime,
  withPicture,
  withThinking,
  withTool,
} from './local.ts';

const LIMITS = limitsOf(DEFAULT_CONFIG);
const { min, max } = LIMITS.players;
const THINKING = LIMITS.thinking_seconds;
const COUNTS = Array.from({ length: max - min + 1 }, (_, i) => min + i);
const { name_max_characters, seed_max_characters } = DEFAULT_CONFIG.engineering.game_page;
const PLACES = ['first', 'second', 'third', 'fourth', 'fifth'];

/** What is being chosen in the bar at the bottom: a seat's picture, or one of its tools. */
type Choosing = { readonly id: number; readonly what: 'picture' } | { readonly id: number; readonly what: 'tool'; readonly place: number };

interface Props {
  readonly setup: LocalSetup;
  readonly onChange: (setup: LocalSetup) => void;
  readonly onStart: () => void;
}

/** New game on this device: the seats, and the board they choose their tools for (GDD §11.2, §3). */
export function SetupScreen({ setup, onChange, onStart }: Props) {
  const [choosing, setChoosing] = useState<Choosing | null>(null);
  // Typing a seed stays quick on a slow phone: the board may lag a keystroke.
  const seed = useDeferredValue(setup.seed);
  const players = setup.seats.length;
  const board = useMemo(() => generateBoard(seed, players, DEFAULT_CONFIG), [seed, players]);
  const seat = setup.seats.find(({ id }) => id === choosing?.id);

  const chooseTool = (id: number, place: number, rock: RockType): void => {
    const next = withTool(setup, id, place, rock);
    onChange(next);
    // On to the seat's next tool, if one is still to be chosen.
    const left = next.seats.find((each) => each.id === id)?.tools.indexOf(null) ?? -1;
    setChoosing(left < 0 ? null : { id, what: 'tool', place: left });
  };

  return (
    <main className="setup">
      <header>
        <h1>Dig It Up</h1>
        <p>
          {min} to {max} players on one device, people or computers.
        </p>
      </header>

      <form onSubmit={(event) => event.preventDefault()}>
        <Choice legend="Players" offered={COUNTS} chosen={players} onChoose={(count) => onChange(withCount(setup, count, LIMITS))} />

        <ol className="seats">
          {setup.seats.map((each) => (
            <SeatRow
              key={each.id}
              seat={each}
              name={nameInSetup(setup, each.id)}
              choosing={choosing?.id === each.id ? choosing : null}
              onName={(name) => onChange(withName(setup, each.id, name))}
              onComputer={(computer) => {
                onChange(withComputer(setup, each.id, computer));
                setChoosing(null);
              }}
              onThinking={(thinking) => onChange(withThinking(setup, each.id, thinking))}
              onChoose={setChoosing}
            />
          ))}
        </ol>

        <label className="switch">
          <input type="checkbox" checked={setup.shuffleSeats} onChange={({ target }) => onChange({ ...setup, shuffleSeats: target.checked })} />
          <span>
            Shuffle seats
            <span className="note">Seats are drawn at random when the game starts.</span>
          </span>
        </label>

        <div className="seed">
          <label htmlFor="seed">Board</label>
          <input
            id="seed"
            value={setup.seed}
            maxLength={seed_max_characters}
            onChange={({ target }) => onChange({ ...setup, seed: target.value })}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" onClick={() => onChange({ ...setup, seed: anotherSeed() })}>
            Another board
          </button>
        </div>
      </form>

      <section className="board">
        <BoardView board={board} />
      </section>
      <BoardKey byDepth={DEFAULT_CONFIG.game.rocks_by_depth} />
      <footer>
        <p>
          <a href={`?page=${BOARD_PAGE}`}>The board page</a>, with every number of the game.
        </p>
        <p>
          <Build />
        </p>
      </footer>

      <div className="setup-bar">
        {choosing === null || seat === undefined ? (
          <StartBar setup={setup} onStart={onStart} />
        ) : (
          <>
            <div className="bar-head">
              <h2>
                {nameInSetup(setup, seat.id)}’s {choosing.what === 'picture' ? 'excavator' : `${PLACES[choosing.place]} tool`}
              </h2>
              <button type="button" onClick={() => setChoosing(null)}>
                Close
              </button>
            </div>
            {choosing.what === 'picture' ? (
              <PictureChooser
                setup={setup}
                seat={seat}
                onChoose={(picture) => {
                  onChange(withPicture(setup, seat.id, picture));
                  setChoosing(null);
                }}
              />
            ) : (
              <ToolChooser chosen={seat.tools[choosing.place] ?? null} onChoose={(rock) => chooseTool(seat.id, choosing.place, rock)} />
            )}
          </>
        )}
      </div>
    </main>
  );
}

interface SeatRowProps {
  readonly seat: LocalSeat;
  readonly name: string;
  readonly choosing: Choosing | null;
  readonly onName: (name: string) => void;
  readonly onComputer: (computer: boolean) => void;
  readonly onThinking: (seconds: string) => void;
  readonly onChoose: (choosing: Choosing) => void;
}

/**
 * One seat: who plays it, its picture and its name, and then a person's starting
 * tools, for everyone to see (Q35), or how long a computer thinks (GDD §11.7).
 */
function SeatRow({ seat, name, choosing, onName, onComputer, onThinking, onChoose }: SeatRowProps) {
  const { id, name: typed, picture, tools, computer } = seat;
  return (
    <li className="seat">
      <Choice
        legend={`${name} is played by a`}
        offered={['person', 'computer']}
        words={['Human', 'Computer']}
        chosen={computer ? 'computer' : 'person'}
        onChoose={(player) => onComputer(player === 'computer')}
      />
      <button
        type="button"
        className="picture"
        aria-label={`${name}: ${nameOfPicture(picture)}. Change it.`}
        aria-pressed={choosing?.what === 'picture'}
        onClick={() => onChoose({ id, what: 'picture' })}
      >
        <Excavator picture={picture} width={44} />
      </button>
      <input
        aria-label={`Name of ${name}`}
        placeholder={name}
        value={typed}
        maxLength={name_max_characters}
        onChange={({ target }) => onName(target.value)}
        autoComplete="off"
        spellCheck={false}
      />
      {!computer &&
        tools.map((rock, place) => (
          <button
            key={place}
            type="button"
            className="tool"
            aria-label={`${name}’s ${PLACES[place]} tool: ${rock ?? 'not chosen'}`}
            aria-pressed={choosing?.what === 'tool' && choosing.place === place}
            onClick={() => onChoose({ id, what: 'tool', place })}
          >
            {rock === null ? <span className="no-tool">?</span> : <Swatch cell={rock} />}
            <span>{rock ?? 'tool'}</span>
          </button>
        ))}
      {computer && (
        <div className="computer">
          <label>
            Thinking time
            <input
              type="number"
              inputMode="numeric"
              min={THINKING.min}
              max={THINKING.max}
              value={seat.thinking}
              aria-label={`Thinking time of ${name}, in seconds`}
              aria-invalid={thinkingSeconds(seat, LIMITS) === null}
              onChange={({ target }) => onThinking(target.value)}
            />
            seconds
          </label>
          <span className="note">
            {THINKING.min} to {THINKING.max}
          </span>
          <p className="note">Chooses its own tools when the game starts.</p>
        </div>
      )}
    </li>
  );
}

/** The bar as it is most of the time: what Start still waits for, and Start (Q53). */
function StartBar({ setup, onStart }: { readonly setup: LocalSetup; readonly onStart: () => void }) {
  const names = (seats: readonly LocalSeat[]): string => listed(seats.map(({ id }) => nameInSetup(setup, id)));
  const choosing = names(stillChoosing(setup));
  const timeless = names(withoutThinkingTime(setup, LIMITS));
  const waits = [
    ...(choosing ? [`Still to choose tools: ${choosing}.`] : []),
    ...(timeless ? [`Thinking time from ${THINKING.min} to ${THINKING.max} seconds: ${timeless}.`] : []),
  ];
  return (
    <div className="start">
      <p aria-live="polite">{waits.join(' ') || 'Everyone is ready.'}</p>
      <button type="button" className="main" disabled={waits.length > 0} onClick={onStart}>
        Start
      </button>
    </div>
  );
}

/** The seven rocks, any of which a tool may be for (Q9). The page behind still scrolls, so the board stays in view. */
function ToolChooser({ chosen, onChoose }: { readonly chosen: RockType | null; readonly onChoose: (rock: RockType) => void }) {
  return (
    <div className="rocks-to-choose">
      {ROCK_TYPES.map((rock) => (
        <button key={rock} type="button" className="tool" aria-pressed={rock === chosen} onClick={() => onChoose(rock)}>
          <Swatch cell={rock} />
          <span>{rock}</span>
        </button>
      ))}
    </div>
  );
}

interface PictureChooserProps {
  readonly setup: LocalSetup;
  readonly seat: LocalSeat;
  readonly onChoose: (picture: PictureId) => void;
}

/** Every excavator there is. One that another seat holds cannot be taken (Q30). */
function PictureChooser({ setup, seat, onChoose }: PictureChooserProps) {
  return (
    <div className="pictures-to-choose">
      {PICTURES.map((picture) => {
        const holder = holderOf(setup.seats, picture);
        const taken = holder !== undefined && holder.id !== seat.id;
        return (
          <button
            key={picture}
            type="button"
            className="picture"
            disabled={taken}
            aria-pressed={holder?.id === seat.id}
            aria-label={taken ? `${nameOfPicture(picture)}, taken by ${nameInSetup(setup, holder.id)}` : nameOfPicture(picture)}
            onClick={() => onChoose(picture)}
          >
            <Excavator picture={picture} width={60} />
          </button>
        );
      })}
    </div>
  );
}
