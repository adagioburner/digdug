import type { ReactNode } from 'react';

/** The top of every online page: the game's name, and one way on. */
export function Header({ children }: { readonly children?: ReactNode }) {
  return (
    <header className="bar-head">
      <h1>Dig It Up</h1>
      {children}
    </header>
  );
}

/** A page with nothing to show but why. */
export function Message({ words, onGames }: { readonly words: string; readonly onGames?: () => void }) {
  return (
    <main>
      <Header />
      <p role="status">{words}</p>
      {onGames && (
        <button type="button" onClick={onGames}>
          Your games
        </button>
      )}
    </main>
  );
}

/** Something that happened, over the page until it is closed. */
export function Notice({ words, onClose }: { readonly words: string; readonly onClose: () => void }) {
  return (
    <div className="notice" role="alert">
      <p>{words}</p>
      <button type="button" onClick={onClose}>
        Close
      </button>
    </div>
  );
}

export function Reconnecting() {
  return (
    <p className="problem" role="status">
      No connection to the server. Trying again…
    </p>
  );
}
