import type { RockType } from '@digdug/config';
import type { Board } from '@digdug/core';
import type { ReactNode } from 'react';

import { Excavator } from '../art/excavators.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { BoardKey, Swatch } from '../board/Swatch.tsx';
import type { SeatInfo } from '../game/source.ts';
import { nameOf } from '../game/words.ts';
import { ThinkingBar } from '../play/ThinkingBar.tsx';

interface Props {
  readonly seats: readonly SeatInfo[];
  /** What each seat has chosen, null for one that has not. */
  readonly tools: readonly (readonly RockType[] | null)[];
  readonly board: Board;
  /** The seat that chooses now, or -1 before the first does. */
  readonly choosing: number;
  /** The way out of it, for whoever has one. */
  readonly way: { readonly words: string; readonly onTap: () => void } | null;
  readonly children?: ReactNode;
}

/** Between Start and the first turn: the computers choose their tools, one after another, for everyone to see (Q33, Q35). */
export function ChoosingScreen({ seats, tools, board, choosing, way, children }: Props) {
  return (
    <main className="setup">
      <header className="bar-head">
        <h1>Dig It Up</h1>
        {way !== null && (
          <button type="button" onClick={way.onTap}>
            {way.words}
          </button>
        )}
      </header>
      {children}
      {choosing < 0 ? (
        <p>The game is starting…</p>
      ) : (
        <ThinkingBar key={choosing} words={`${nameOf(seats, choosing)} is choosing its tools…`} seconds={seats[choosing]?.thinkingSeconds ?? 0} />
      )}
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
      <BoardKey />
    </main>
  );
}
