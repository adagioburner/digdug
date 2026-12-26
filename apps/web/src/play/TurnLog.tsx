import { Excavator } from '../art/excavators.tsx';
import { Dialog } from '../Ask.tsx';
import { type Entry, journal } from '../game/journal.ts';
import type { GameView, PlaySource, SeatInfo } from '../game/source.ts';
import { nameOf, whyEnded } from '../game/words.ts';

interface Props {
  readonly view: GameView;
  readonly source: Pick<PlaySource, 'seats' | 'seed' | 'marketSeed'>;
  readonly onClose: () => void;
}

/** Every turn so far, the newest first (Q52). */
export function TurnLog({ view, source: { seats, seed, marketSeed }, onClose }: Props) {
  return (
    <Dialog title="Turn log" className="log" onClose={onClose}>
      <ol>
        {journal(view, seats)
          .reverse()
          .map((entry) => (
            <LogEntry key={entry.turn} entry={entry} seats={seats} />
          ))}
      </ol>
      <p className="note">
        The board is “{seed}”{marketSeed !== null && <>, and its market is drawn from “{marketSeed}”</>}.
      </p>
      <div className="foot">
        <button type="button" className="main" onClick={onClose}>
          Close
        </button>
      </div>
    </Dialog>
  );
}

function LogEntry({ entry: { turn, round, seat, lines, money, result }, seats }: { readonly entry: Entry; readonly seats: readonly SeatInfo[] }) {
  const info = seats[seat];
  return (
    <li>
      <h3>
        {info && <Excavator picture={info.picture} width={32} />}
        {nameOf(seats, seat)}
        <span>
          turn {turn}, round {round}
        </span>
      </h3>
      {lines.map((line, i) => (
        <p key={i}>{line}</p>
      ))}
      {lines.length === 0 && <p className="note">Playing now.</p>}
      {result !== null && <p>{whyEnded(result)}</p>}
      {money !== null && <p className="standing">{money.map((held, each) => `${nameOf(seats, each)} ${held}`).join(', ')}</p>}
    </li>
  );
}
