import type { GameState, HexId } from '@digdug/core';
import { type CSSProperties, useEffect, useRef } from 'react';

import { CORNER, drawingSize, middleOf } from '../board/geometry.ts';
import type { SeatInfo } from '../game/source.ts';
import { sightOf } from '../game/view.ts';
import { aboutHex } from '../game/words.ts';

interface Props {
  readonly state: GameState;
  readonly seats: readonly SeatInfo[];
  readonly hex: HexId;
  readonly onDig: () => void;
}

/**
 * What a tapped hex is, on the board just above it, with the button that digs
 * it (Q51). It lies on the board and scrolls with it, so it takes no room from
 * the board (Q56).
 */
export function HexNote({ state, seats, hex, onDig }: Props) {
  const note = useRef<HTMLDivElement>(null);
  // Above a hex at the top of the screen there is no room: the page moves by as much as it takes.
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    note.current?.scrollIntoView({ block: 'nearest', behavior: still ? 'auto' : 'smooth' });
  }, [hex]);

  const { board } = state;
  const { width, height } = drawingSize(board);
  const { x, y } = middleOf(board, hex);
  const top = y - (Math.sqrt(3) / 2) * CORNER;
  const style = { '--across': `${(100 * x) / width}%`, '--up': `${100 - (100 * top) / height}%` } as CSSProperties;
  const sight = sightOf(state, hex);
  const { what, more } = aboutHex(sight, state, seats);

  return (
    <div ref={note} className="hex-note" style={style}>
      <p aria-live="polite">
        <strong>{what}</strong>
        <span>{more}</span>
      </p>
      {sight.kind === 'rock' && sight.refusal === null && (
        <button type="button" className="main" onClick={onDig}>
          Dig
        </button>
      )}
    </div>
  );
}
