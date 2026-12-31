import type { SetupState, StartedGame } from '@digdug/protocol';

import { BoardView } from '../board/BoardView.tsx';
import { offers } from '../game/view.ts';
import { MarketRow } from '../play/Rows.tsx';
import { PlayerCards } from '../play/PlayerCards.tsx';
import { Header } from './parts.tsx';
import { infoOf } from './view.ts';

/** A game that has started, as it begins. Taking turns in it is phase 6. */
export function StartedScreen({ setup, game: { start }, onGames }: { readonly setup: SetupState; readonly game: StartedGame; readonly onGames: () => void }) {
  return (
    <main className="started">
      <Header>
        <button type="button" onClick={onGames}>
          Your games
        </button>
      </Header>
      <h2>{setup.name}</h2>
      <p>The game has started, and this is how it begins. Taking turns online is not built yet: it comes next.</p>
      <PlayerCards state={start} seats={infoOf(setup)} />
      <section>
        <h2>Market</h2>
        <MarketRow offers={offers(start)} chosen={null} onTap={null} />
      </section>
      <section className="board">
        <BoardView board={start.board} />
      </section>
    </main>
  );
}
