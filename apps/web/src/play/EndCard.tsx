import { type GameState, roundOf } from '@digdug/core';

import { Excavator } from '../art/excavators.tsx';
import { Dialog } from '../Ask.tsx';
import type { SeatInfo } from '../game/source.ts';
import { coins, nameOf, whoWon, whyEnded } from '../game/words.ts';

interface Props {
  readonly state: GameState;
  readonly seats: readonly SeatInfo[];
  readonly onClose: () => void;
  readonly onNewGame: () => void;
}

/** How the game came out (Q58): who won, why it ended, and what everyone has. */
export function EndCard({ state, seats, onClose, onNewGame }: Props) {
  const { result, players, turn } = state;
  if (result === null) return null;
  const standing = players.map(({ money }, seat) => ({ seat, money })).sort((a, b) => b.money - a.money);
  return (
    <Dialog title={whoWon(result, state, seats)} className="end" onClose={onClose}>
      <p>{whyEnded(result)}</p>
      <ol>
        {standing.map(({ seat, money }) => {
          const info = seats[seat];
          return (
            <li key={seat} className={result.winners.includes(seat) ? 'winner' : undefined}>
              {info && <Excavator picture={info.picture} width={44} />}
              <span className="name">{nameOf(seats, seat)}</span>
              <span className="money">{coins(money)}</span>
            </li>
          );
        })}
      </ol>
      <p className="note">
        {turn.number} turns, {roundOf(state)} rounds.
      </p>
      <div className="answers">
        <button type="button" onClick={onClose}>
          Close
        </button>
        <button type="button" className="main" onClick={onNewGame}>
          New game
        </button>
      </div>
    </Dialog>
  );
}
