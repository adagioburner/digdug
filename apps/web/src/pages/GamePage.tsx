import { DEFAULT_CONFIG } from '@digdug/config';
import { useEffect, useState } from 'react';

import { type HotseatGame, hotseatGame } from '../game/hotseat.ts';
import { browserStore, forget, keepAsItGoes, resume } from '../game/kept.ts';
import { PlayScreen } from '../play/PlayScreen.tsx';
import { anotherSeed, secureDraw } from '../random.ts';
import { keepSeats, limitsOf, type LocalSetup, newLocalSetup, readSeats } from '../setup/local.ts';
import { SetupScreen } from '../setup/SetupScreen.tsx';
import { startOf } from '../setup/start.ts';

const store = browserStore();

function nextSetup(): LocalSetup {
  return newLocalSetup(limitsOf(DEFAULT_CONFIG), anotherSeed(), readSeats(store));
}

/** A game on this device: the one this browser has kept, or New game where there is none (GDD §11.6). */
export function GamePage() {
  const [game, setGame] = useState<HotseatGame | null>(() => resume(store));
  const [setup, setSetup] = useState(nextSetup);
  useEffect(() => (game === null ? undefined : keepAsItGoes(store, game)), [game]);

  const start = (): void => {
    keepSeats(store, setup);
    setGame(hotseatGame(startOf(setup, DEFAULT_CONFIG, secureDraw)));
    window.scrollTo(0, 0);
  };
  const newGame = (): void => {
    forget(store);
    setGame(null);
    setSetup(nextSetup());
    window.scrollTo(0, 0);
  };

  return game === null ? (
    <SetupScreen setup={setup} onChange={setSetup} onStart={start} />
  ) : (
    <PlayScreen source={game} onNewGame={newGame} />
  );
}
