import { DEFAULT_CONFIG } from '@digdug/config';
import type { User } from '@digdug/protocol';
import { useCallback, useEffect, useState } from 'react';

import { GamePage } from '../pages/GamePage.tsx';
import { addressOfRoute, type OnlineRoute, onlineRouteFrom } from '../pages/settings.ts';
import type { LocalSetup } from '../setup/local.ts';
import { createGame, logOut, UNREACHABLE, whoAmI } from './api.ts';
import { GameListScreen } from './GameListScreen.tsx';
import { LoginScreen } from './LoginScreen.tsx';
import { OnlineGamePage } from './OnlineGamePage.tsx';
import { Message } from './parts.tsx';
import { newGameFrom } from './view.ts';

const { most } = DEFAULT_CONFIG.engineering.online.reconnect_seconds;

function routeNow(): OnlineRoute {
  return onlineRouteFrom(window.location.search) ?? { at: 'games' };
}

/** The online part of the site (GDD §11.3): the login page, and for someone who is logged in the page the address names. */
export function OnlinePage() {
  /** Undefined until the server has said, and null for nobody. */
  const [user, setUser] = useState<User | null | undefined>(undefined);
  const [unreachable, setUnreachable] = useState(false);
  const [route, setRoute] = useState(routeNow);
  /** A game whose "Play online" was just turned off, on its way to this device. */
  const [brought, setBrought] = useState<LocalSetup | null>(null);

  useEffect(() => {
    const follow = (): void => {
      setBrought(null);
      setRoute(routeNow());
    };
    window.addEventListener('popstate', follow);
    return () => window.removeEventListener('popstate', follow);
  }, []);

  /** Asks who is logged in: on opening, and when a socket would not open. Without an answer nobody is logged out. */
  const look = useCallback((): void => {
    whoAmI().then(
      (found) => {
        setUnreachable(false);
        // The same person stays the same object, so that nothing is drawn anew.
        setUser((before) => (before?.id === found?.id && before !== undefined ? before : found));
      },
      () => setUnreachable(true),
    );
  }, []);
  useEffect(look, [look]);
  useEffect(() => {
    if (user !== undefined || !unreachable) return;
    const timer = setInterval(look, most * 1000);
    return () => clearInterval(timer);
  }, [user, unreachable, look]);

  const go = useCallback((to: OnlineRoute, setup: LocalSetup | null = null): void => {
    window.history.pushState(null, '', addressOfRoute(to));
    setBrought(setup);
    setRoute(to);
    window.scrollTo(0, 0);
  }, []);
  const toGames = (): void => go({ at: 'games' });

  if (user === undefined) return <Message words={unreachable ? UNREACHABLE : 'One moment…'} />;
  if (user === null) return <LoginScreen onIn={setUser} />;
  switch (route.at) {
    case 'games':
      return (
        <GameListScreen
          user={user}
          onOpen={(id) => go({ at: 'game', id })}
          onLogOut={async () => {
            await logOut();
            setUser(null);
          }}
          onRefused={look}
        />
      );
    case 'game':
      return <OnlineGamePage key={route.id} id={route.id} user={user} onGames={toGames} onDevice={(setup) => go({ at: 'device' }, setup)} onRefused={look} />;
    case 'device':
      return (
        <GamePage
          brought={brought}
          online={{ create: async (setup) => go({ at: 'game', id: await createGame(newGameFrom(setup, user)) }), onGames: toGames }}
        />
      );
  }
}
