import type { GameId, GameSummary, User } from '@digdug/protocol';
import { useState } from 'react';

import { anotherSeed } from '../random.ts';
import { createGame } from './api.ts';
import { Header, Reconnecting } from './parts.tsx';
import { useChannel } from './socket.ts';
import { useMinutes } from './useMinutes.ts';
import { freshGame } from './view.ts';
import { aboutGame } from './words.ts';

interface Props {
  readonly user: User;
  readonly onOpen: (id: GameId) => void;
  /** It throws an error with a sentence for the person if it did not work. */
  readonly onLogOut: () => Promise<void>;
  readonly onRefused: () => void;
}

/** The game list as it stands on the server: it is sent again whenever a row changes. */
export function GameListScreen({ user, onOpen, onLogOut, onRefused }: Props) {
  const [games, setGames] = useState<readonly GameSummary[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const { opened } = useChannel('/api/lobby', (message) => message.type === 'lobby.games' && setGames(message.games), onRefused);

  const run = (work: Promise<void>): void => {
    setBusy(true);
    setProblem(null);
    work.catch((error: Error) => {
      setBusy(false);
      setProblem(error.message);
    });
  };

  return (
    <main>
      <Header>
        <button type="button" disabled={busy} onClick={() => run(onLogOut())}>
          Log out
        </button>
      </Header>
      <p>
        Logged in as <strong>{user.username}</strong>.
      </p>
      <button
        type="button"
        className="main"
        disabled={busy}
        // The game is stored and listed at once, and set up on its own page (GDD §11.2).
        onClick={() => run(createGame(freshGame(anotherSeed(), user)).then(onOpen))}
      >
        New game
      </button>
      {problem !== null && (
        <p className="problem" role="alert">
          {problem}
        </p>
      )}
      {games === null ? <p role="status">Loading the games…</p> : <GameLists games={games} user={user} onOpen={onOpen} />}
      {opened === 0 && games !== null && <Reconnecting />}
    </main>
  );
}

/** "Your games" and "Open games" (GDD §11.3). */
export function GameLists({ games, user, onOpen }: { readonly games: readonly GameSummary[]; readonly user: User; readonly onOpen: (id: GameId) => void }) {
  const now = useMinutes();
  const list = (shown: readonly GameSummary[], none: string): React.ReactNode =>
    shown.length === 0 ? (
      <p className="note">{none}</p>
    ) : (
      <ul className="games">
        {shown.map((game) => (
          <li key={game.id}>
            <div>
              <h3>{game.name}</h3>
              <p className="note">{aboutGame(game, user.username, now)}</p>
            </div>
            <button type="button" aria-label={`${wordOf(game)}: ${game.name}`} onClick={() => onOpen(game.id)}>
              {wordOf(game)}
            </button>
          </li>
        ))}
      </ul>
    );
  return (
    <>
      <h2>Your games</h2>
      {list(games.filter(({ mine }) => mine), 'You are not in a game yet.')}
      <h2>Open games</h2>
      {list(games.filter(({ mine }) => !mine), 'No game is waiting for players.')}
    </>
  );
}

function wordOf({ mine, asked }: GameSummary): string {
  return mine || asked ? 'Open' : 'Ask to join';
}
