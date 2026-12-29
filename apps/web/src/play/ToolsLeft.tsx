import { type GameState, type ToolsAtHand, toolsAtHand } from '@digdug/core';
import type { CSSProperties } from 'react';

import { Excavator, LIVERIES } from '../art/excavators.tsx';
import { Swatch } from '../board/Swatch.tsx';
import type { SeatInfo } from '../game/source.ts';
import { coins, nameOf } from '../game/words.ts';

interface Props {
  readonly state: GameState;
  readonly seats: readonly SeatInfo[];
}

/**
 * Every tool that can still dig this turn, right beside the board (Q61): the
 * player on turn's own, large and in their colour, and under them everyone
 * else's, in the order the rules take them, with what a dig costs.
 */
export function ToolsLeft({ state, seats }: Props) {
  const seat = seats[state.onTurn];
  if (seat === undefined) return null;
  const name = nameOf(seats, state.onTurn);
  const [own, ...others] = toolsAtHand(state);
  const style = { '--livery': LIVERIES[seat.picture].colour, '--places': state.rules.n_tools_max } as CSSProperties;
  return (
    <div className="tools-left" style={style}>
      <Excavator picture={seat.picture} width={48} />
      {own === undefined || own.tools.length === 0 ? (
        <p className="own">All of {name}’s tools are used.</p>
      ) : (
        <ul className="own" aria-label={`${name}’s own tools, still to use`}>
          {own.tools.map(({ place, rock }) => (
            <li key={place} className="tool">
              <Swatch cell={rock} />
              <span>{rock}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="price">Others’ tools, {coins(state.rules.excavator_fee)} each</p>
      <ul className="others">
        {others.map((theirs) => (
          <OthersTools key={theirs.owner} theirs={theirs} seats={seats} />
        ))}
      </ul>
    </div>
  );
}

/** Another player's tools. With none left they keep their place, so that the board does not move in the middle of a turn. */
function OthersTools({ theirs: { owner, canPay, tools }, seats }: { readonly theirs: ToolsAtHand; readonly seats: readonly SeatInfo[] }) {
  const seat = seats[owner];
  if (seat === undefined) return null;
  return (
    <li className={canPay ? undefined : 'cannot-pay'} data-seat={owner}>
      <Excavator picture={seat.picture} width={28} />
      <ul aria-label={`${nameOf(seats, owner)}’s tools, still to use`}>
        {tools.map(({ place, rock }) => (
          <li key={place} title={rock}>
            <Swatch cell={rock} />
            <span className="unseen">{rock}</span>
          </li>
        ))}
      </ul>
    </li>
  );
}
