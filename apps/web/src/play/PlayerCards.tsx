import type { GameState, Seat } from '@digdug/core';
import { type CSSProperties, useEffect, useRef } from 'react';

import { Excavator, LIVERIES } from '../art/excavators.tsx';
import { Swatch } from '../board/Swatch.tsx';
import type { SeatInfo } from '../game/source.ts';
import { coins, nameOf } from '../game/words.ts';

/** Everyone's money and tools, open to all (Q34), in one row that slides to the player on turn (Q56). */
export function PlayerCards({ state, seats }: { readonly state: GameState; readonly seats: readonly SeatInfo[] }) {
  const row = useRef<HTMLOListElement>(null);
  const { onTurn } = state;
  useEffect(() => {
    const card = row.current?.children[onTurn];
    if (!(card instanceof HTMLElement) || row.current === null) return;
    // Only the row moves: `scrollIntoView` could move the page, and the board with it.
    const middle = card.offsetLeft - (row.current.clientWidth - card.offsetWidth) / 2;
    row.current.scrollTo({ left: middle, behavior: 'smooth' });
  }, [onTurn]);

  return (
    <ol className="cards" ref={row}>
      {state.players.map((_, seat) => (
        <PlayerCard key={seat} seat={seat} state={state} seats={seats} />
      ))}
    </ol>
  );
}

function PlayerCard({ seat, state, seats }: { readonly seat: Seat; readonly state: GameState; readonly seats: readonly SeatInfo[] }) {
  const player = state.players[seat];
  const info = seats[seat];
  if (player === undefined || info === undefined) return null;
  const playing = seat === state.onTurn && state.result === null;
  const style = { '--livery': LIVERIES[info.picture].colour } as CSSProperties;
  return (
    <li className={playing ? 'card on-turn' : 'card'} style={style} data-seat={seat} aria-current={playing ? 'true' : undefined}>
      <Excavator picture={info.picture} width={36} />
      <span className="name">{nameOf(seats, seat)}</span>
      <span className="money" aria-label={coins(player.money)}>
        {player.money}
      </span>
      <ul className="tools" aria-label="Tools">
        {player.tools.map(({ rock, used }, place) => (
          <li key={place} className={used ? 'used' : undefined} title={used ? `${rock}, used this turn` : rock}>
            <Swatch cell={rock} />
            <span className="unseen">{used ? `${rock}, used this turn` : rock}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
