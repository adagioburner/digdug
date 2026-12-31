import { DEFAULT_CONFIG } from '@digdug/config';

import { Excavator } from '../art/excavators.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { BoardKey, Swatch } from '../board/Swatch.tsx';
import { nameOf } from '../game/words.ts';
import { ThinkingBar } from '../play/ThinkingBar.tsx';
import { seatChoosing, type UnfinishedStart } from './choosing.ts';

interface Props {
  readonly start: UnfinishedStart;
  /** Back to New game, with everything as it was set. */
  readonly onBack: () => void;
}

/** Between Start and the first turn: the computers choose their tools, one after another, for everyone to see (Q33, Q35). */
export function ChoosingScreen({ start, onBack }: Props) {
  const { seats, tools, board } = start;
  const choosing = seatChoosing(start);
  return (
    <main className="setup">
      <header className="bar-head">
        <h1>Dig It Up</h1>
        <button type="button" onClick={onBack}>
          Back
        </button>
      </header>
      <ThinkingBar key={choosing} words={`${nameOf(seats, choosing)} is choosing its tools…`} seconds={seats[choosing]?.thinkingSeconds ?? 0} />
      <ol className="seats chosen-tools">
        {seats.map(({ name, picture }, seat) => (
          <li key={seat} className="seat chosen">
            <span className="picture">
              <Excavator picture={picture} width={44} />
            </span>
            <span className="name">{name}</span>
            {tools[seat]?.map((rock, place) => (
              <span key={place} className="tool">
                <Swatch cell={rock} />
                <span>{rock}</span>
              </span>
            ))}
          </li>
        ))}
      </ol>
      <section className="board">
        <BoardView board={board} />
      </section>
      <BoardKey byDepth={DEFAULT_CONFIG.game.rocks_by_depth} />
    </main>
  );
}
