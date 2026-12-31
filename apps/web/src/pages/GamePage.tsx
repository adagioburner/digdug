import { DEFAULT_CONFIG } from '@digdug/config';
import { useEffect, useState } from 'react';

import { Ask } from '../Ask.tsx';
import { pageClock } from '../game/clock.ts';
import { playComputers } from '../game/computer.ts';
import { type HotseatGame, hotseatGame } from '../game/hotseat.ts';
import { browserStore, forget, keepAsItGoes, resume } from '../game/kept.ts';
import { PlayScreen } from '../play/PlayScreen.tsx';
import { anotherSeed, secureDraw } from '../random.ts';
import { chooseNext, finished, seatChoosing, type UnfinishedStart } from '../setup/choosing.ts';
import { ChoosingScreen } from '../setup/ChoosingScreen.tsx';
import { DeviceSetup } from '../setup/DeviceSetup.tsx';
import { keepSeats, limitsOf, type LocalSetup, newLocalSetup, readSeats } from '../setup/local.ts';
import { startOf } from '../setup/start.ts';

const store = browserStore();

function nextSetup(): LocalSetup {
  return newLocalSetup(limitsOf(DEFAULT_CONFIG), anotherSeed(), readSeats(store));
}

/** Whether this browser keeps a game that is not over. */
function keepsAGame(): boolean {
  const kept = resume(store);
  return kept !== null && kept.view().state.result === null;
}

interface Props {
  /** A game that was online until "Play online" was turned off, to be set up on here. */
  readonly brought?: LocalSetup | null;
  /** For someone who is logged in: how to store the game on the server. It throws an error with a sentence for them. */
  readonly online?: { readonly create: (setup: LocalSetup) => Promise<void>; readonly onGames: () => void };
}

/** A game on this device: the one this browser has kept, or New game where there is none (GDD §11.6). */
export function GamePage({ brought = null, online }: Props) {
  const [game, setGame] = useState<HotseatGame | null>(() => (brought === null ? resume(store) : null));
  const [setup, setSetup] = useState(() => brought ?? nextSetup());
  /** A game that has been started and waits for its computers to choose their tools. */
  const [starting, setStarting] = useState<UnfinishedStart | null>(null);
  const [replacing, setReplacing] = useState(false);
  const [turning, setTurning] = useState<{ readonly busy: boolean; readonly problem: string | null }>({ busy: false, problem: null });
  useEffect(() => (game === null ? undefined : keepAsItGoes(store, game)), [game]);
  useEffect(() => (game === null ? undefined : playComputers(game, pageClock)), [game]);
  useEffect(() => (starting === null ? undefined : chooseNext(starting, pageClock, goOn)), [starting]);

  const goOn = (start: UnfinishedStart): void => {
    const whole = finished(start);
    setStarting(whole === null ? start : null);
    if (whole !== null) setGame(hotseatGame(whole));
  };
  const start = (): void => {
    setReplacing(false);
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
  const turnOn = (create: (setup: LocalSetup) => Promise<void>): void => {
    setTurning({ busy: true, problem: null });
    create(setup).catch((error: unknown) => setTurning({ busy: false, problem: error instanceof Error ? error.message : String(error) }));
  };

  if (game !== null) return <PlayScreen source={game} onNewGame={newGame} />;
  if (starting !== null) {
    const { seats, tools, board } = starting;
    const back = { words: 'Back', onTap: () => setStarting(null) };
    return <ChoosingScreen seats={seats} tools={tools} board={board} choosing={seatChoosing(starting)} way={back} />;
  }
  return (
    <>
      <DeviceSetup
        setup={setup}
        onChange={setSetup}
        // One game is kept in a browser, and one that was online would take its place (Q59).
        onStart={() => (brought !== null && keepsAGame() ? setReplacing(true) : start())}
        online={online && { ...turning, onTurnOn: () => turnOn(online.create), onGames: online.onGames }}
      />
      {replacing && (
        <Ask question="Start this game?" no="Not yet" yes="Start" onNo={() => setReplacing(false)} onYes={start}>
          <p>There is a game on this device that is not over. This one takes its place.</p>
        </Ask>
      )}
    </>
  );
}
