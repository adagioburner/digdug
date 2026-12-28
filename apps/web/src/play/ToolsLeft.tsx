import { type GameState, playerOnTurn } from '@digdug/core';
import type { CSSProperties } from 'react';

import { Excavator, LIVERIES } from '../art/excavators.tsx';
import { Swatch } from '../board/Swatch.tsx';
import type { SeatInfo } from '../game/source.ts';
import { nameOf } from '../game/words.ts';

/** The tools the player on turn can still dig with this turn, large and in the player's colour, right beside the board (Q61). */
export function ToolsLeft({ state, seats }: { readonly state: GameState; readonly seats: readonly SeatInfo[] }) {
  const seat = seats[state.onTurn];
  if (seat === undefined) return null;
  const name = nameOf(seats, state.onTurn);
  const left = playerOnTurn(state).tools.filter(({ used }) => !used);
  return (
    <div className="tools-left" style={{ '--livery': LIVERIES[seat.picture].colour } as CSSProperties}>
      <Excavator picture={seat.picture} width={48} />
      {left.length === 0 ? (
        <p>All of {name}’s tools are used.</p>
      ) : (
        <ul aria-label={`Tools ${name} can still use`}>
          {left.map(({ rock }, place) => (
            <li key={place} className="tool">
              <Swatch cell={rock} />
              <span>{rock}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
