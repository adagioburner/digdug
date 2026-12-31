import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { type ReactNode, useDeferredValue, useMemo, useState } from 'react';

import { BoardView } from '../board/BoardView.tsx';
import { BoardKey } from '../board/Swatch.tsx';
import { Choice } from '../Choice.tsx';
import { anotherSeed } from '../random.ts';
import { PictureChooser, ToolChooser } from './Choosers.tsx';
import { type Choosing, PLACES, SeatRow } from './SeatRow.tsx';
import { TextBox } from './TextBox.tsx';
import type { SeatView, SetupChanges, SetupView } from './view.ts';

const { min, max } = DEFAULT_CONFIG.game.players;
const COUNTS = Array.from({ length: max - min + 1 }, (_, i) => min + i);
const { seed_max_characters } = DEFAULT_CONFIG.engineering.game_page;

interface Props {
  readonly view: SetupView;
  readonly changes: SetupChanges;
  /** How long typing rests before it counts, or null where every keystroke does. */
  readonly settleMs: number | null;
  readonly header: ReactNode;
  /** What only an online game has, above the seats. */
  readonly above?: ReactNode;
  readonly footer: ReactNode;
  /** The bar at the bottom while nothing is being chosen in it. */
  readonly bar: ReactNode;
}

/**
 * Setting up a game: the seats, and the board they choose their tools for (GDD
 * §11.2, §3). One screen for a game on this device and for one on the server:
 * it shows a `SetupView` and passes on what is changed.
 */
export function SetupScreen({ view, changes, settleMs, header, above, footer, bar }: Props) {
  const [choosing, setChoosing] = useState<Choosing | null>(null);
  const { seats, request, mayChangeGame } = view;
  // Typing a seed stays quick on a slow phone: the board may lag a keystroke.
  const seed = useDeferredValue(view.seed);
  const players = seats.length;
  const board = useMemo(() => view.board ?? generateBoard(seed, players, DEFAULT_CONFIG), [view.board, seed, players]);
  // Whoever was choosing may have lost the seat meanwhile.
  const seat = [...seats, ...(request === null ? [] : [request])].find(({ id, may }) => id === choosing?.id && may.person);

  const chooseTool = ({ id, tools }: SeatView, place: number, rock: RockType): void => {
    changes.tool(id, place, rock);
    // On to the seat's next tool, if one is still to be chosen.
    const left = tools.findIndex((tool, other) => tool === null && other !== place);
    setChoosing(left < 0 ? null : { id, what: 'tool', place: left });
  };
  const row = (each: SeatView): ReactNode => (
    <SeatRow
      seat={each}
      choosing={choosing?.id === each.id ? choosing : null}
      settleMs={settleMs}
      changes={{
        ...changes,
        control: (id, computer) => {
          changes.control(id, computer);
          setChoosing(null);
        },
      }}
      onChoose={setChoosing}
    />
  );

  return (
    <main className="setup">
      {header}
      {above}
      {request !== null && (
        <section>
          <h2>Join this game</h2>
          <div className="seat request">{row(request)}</div>
        </section>
      )}

      <form onSubmit={(event) => event.preventDefault()}>
        {mayChangeGame && (
          <Choice
            legend="Players"
            offered={COUNTS.filter((count) => count >= view.fewestPlayers)}
            chosen={players}
            onChoose={changes.count}
          />
        )}

        <ol className="seats">
          {seats.map((each) => (
            <li key={each.id} className="seat">
              {row(each)}
            </li>
          ))}
        </ol>

        {mayChangeGame ? (
          <>
            <label className="switch">
              <input type="checkbox" checked={view.shuffleSeats} onChange={({ target }) => changes.shuffle(target.checked)} />
              <span>
                Shuffle seats
                <span className="note">Seats are drawn at random when the game starts.</span>
              </span>
            </label>

            <div className="seed">
              <label htmlFor="seed">Board</label>
              <TextBox
                id="seed"
                value={view.seed}
                maxLength={seed_max_characters}
                onText={changes.seed}
                settleMs={settleMs}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
              />
              <button type="button" onClick={() => changes.seed(anotherSeed())}>
                Another board
              </button>
            </div>
          </>
        ) : (
          view.shuffleSeats && <p className="note">Seats are drawn at random when the game starts.</p>
        )}
      </form>

      <section className="board">
        <BoardView board={board} />
      </section>
      <BoardKey />
      {footer}

      <div className="setup-bar">
        {choosing === null || seat === undefined ? (
          bar
        ) : (
          <>
            <div className="bar-head">
              <h2>
                {seat.called}’s {choosing.what === 'picture' ? 'excavator' : `${PLACES[choosing.place]} tool`}
              </h2>
              <button type="button" onClick={() => setChoosing(null)}>
                Close
              </button>
            </div>
            {choosing.what === 'picture' ? (
              <PictureChooser
                seat={seat}
                onChoose={(picture) => {
                  changes.picture(seat.id, picture);
                  setChoosing(null);
                }}
              />
            ) : (
              <ToolChooser chosen={seat.tools[choosing.place] ?? null} onChoose={(rock) => chooseTool(seat, choosing.place, rock)} />
            )}
          </>
        )}
      </div>
    </main>
  );
}

interface StartBarProps {
  /** What Start still waits for, or that everyone is ready. */
  readonly words: string;
  readonly button: { readonly words: string; readonly onTap: () => void; readonly disabled?: boolean } | null;
}

/** The bar as it is most of the time: how things stand, and the one thing to do next (Q53). */
export function StartBar({ words, button }: StartBarProps) {
  return (
    <div className="start">
      <p aria-live="polite">{words}</p>
      {button !== null && (
        <button type="button" className="main" disabled={button.disabled} onClick={button.onTap}>
          {button.words}
        </button>
      )}
    </div>
  );
}
