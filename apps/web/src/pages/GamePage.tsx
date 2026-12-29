import { DEFAULT_CONFIG } from '@digdug/config';
import { useEffect, useState } from 'react';

import { pageClock } from '../game/clock.ts';
import { playComputers } from '../game/computer.ts';
import { type HotseatGame, hotseatGame } from '../game/hotseat.ts';
import { browserStore, forget, keepAsItGoes, resume } from '../game/kept.ts';
import { PlayScreen } from '../play/PlayScreen.tsx';
import { anotherSeed, secureDraw } from '../random.ts';
import { chooseNext, finished, type UnfinishedStart } from '../setup/choosing.ts';
import { ChoosingScreen } from '../setup/ChoosingScreen.tsx';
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
  /** A game that has been started and waits for its computers to choose their tools. */
  const [starting, setStarting] = useState<UnfinishedStart | null>(null);
  useEffect(() => (game === null ? undefined : keepAsItGoes(store, game)), [game]);
  useEffect(() => (game === null ? undefined : playComputers(game, pageClock)), [game]);
  useEffect(() => (starting === null ? undefined : chooseNext(starting, pageClock, goOn)), [starting]);

  const goOn = (start: UnfinishedStart): void => {
    const whole = finished(start);
    setStarting(whole === null ? start : null);
    if (whole !== null) setGame(hotseatGame(whole));
  };
  const start = (): void => {
    keepSeats(store, setup);
    goOn(startOf(setup, DEFAULT_CONFIG, secureDraw));
    window.scrollTo(0, 0);
  };
  const newGame = (): void => {
    forget(store);
    setGame(null);
    setSetup(nextSetup());
    window.scrollTo(0, 0);
  };

  if (game !== null) return <PlayScreen source={game} onNewGame={newGame} />;
  if (starting !== null) return <ChoosingScreen start={starting} onBack={() => setStarting(null)} />;
  return <SetupScreen setup={setup} onChange={setSetup} onStart={start} />;
}
