import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { computerChoosing, type GameId, type GameMessage, seatOf, type SetupState, stampOf, type User } from '@digdug/protocol';
import { useEffect, useMemo, useState } from 'react';

import { Ask } from '../Ask.tsx';
import { pageClock } from '../game/clock.ts';
import { newMarketSeed } from '../random.ts';
import { ChoosingScreen } from '../setup/ChoosingScreen.tsx';
import type { LocalSetup } from '../setup/local.ts';
import { type GamePageState, NOTHING_YET, received, type Sent, sent, withAhead } from './gameState.ts';
import { OnlineSetup } from './OnlineSetup.tsx';
import { Message, Notice, Reconnecting } from './parts.tsx';
import { useChannel } from './socket.ts';
import { StartedScreen } from './StartedScreen.tsx';
import { allOf, awaited, helpStart } from './starting.ts';
import { infoOf, localFrom } from './view.ts';
import { whyClosed } from './words.ts';

const STAMP = stampOf(DEFAULT_CONFIG);

interface Props {
  readonly id: GameId;
  readonly user: User;
  readonly onGames: () => void;
  /** "Play online" was turned off: the game goes on being set up on this device. */
  readonly onDevice: (setup: LocalSetup) => void;
  readonly onRefused: () => void;
}

/** One online game, as far as it has come: being set up, starting, or started. All of it is the server's word, sent again on every connection. */
export function OnlineGamePage({ id, user, onGames, onDevice, onRefused }: Props) {
  const [state, setState] = useState<GamePageState>(NOTHING_YET);
  /** The setup as it is taken to this device, once the server has cancelled the game. */
  const [leaving, setLeaving] = useState<LocalSetup | null>(null);
  const [cancelling, setCancelling] = useState(false);
  const { opened, send: sendNow } = useChannel(`/api/games/${id}`, (message) => setState((before) => received(before, message, user.id)), onRefused);
  const { setup, game, gone, notice, ahead } = state;
  const master = setup !== null && setup.gameMaster.id === user.id;

  const send = (message: GameMessage, seat?: string, what: Sent = {}): void => {
    const went = sendNow(message);
    setState((before) => {
      if (!went) return { ...before, notice: 'There is no connection, so that was not saved. Try again in a moment.' };
      return { ...(seat === undefined ? before : sent(before, seat, what)), notice: null };
    });
  };
  // What was on its way when the connection went may be lost, and everything comes again.
  useEffect(() => setState((before) => ({ ...before, ahead: {} })), [opened]);

  const closed = setup === null ? null : whyClosed(setup, user.id);
  useEffect(() => {
    if (closed !== null && leaving !== null) onDevice(leaving);
  }, [closed, leaving]);

  // Seats are drawn and tools chosen while it starts, but what this page has to do is named, so it is not begun anew at every change.
  const task = setup !== null && master && opened > 0 && setup.stamp === STAMP ? awaited(setup) : null;
  useEffect(() => {
    if (task === null || setup === null) return;
    return helpStart(setup, newMarketSeed(), pageClock, sendNow);
  }, [task, opened]);

  if (gone !== null) return <Message words={gone} onGames={onGames} />;
  if (setup === null) return <Message words={opened === 0 ? 'Connecting to the server…' : 'Loading the game…'} onGames={onGames} />;
  if (closed !== null) return <Message words={closed} onGames={onGames} />;
  if (game !== null) return <StartedScreen setup={setup} game={game} onGames={onGames} />;
  if (setup.phase === 'started') {
    const words = seatOf(setup, user.id) === undefined ? 'This game started without you.' : 'Loading the game…';
    return <Message words={words} onGames={onGames} />;
  }

  const above = (
    <>
      {opened === 0 && <Reconnecting />}
      {setup.stamp !== STAMP && (
        <div className="problem" role="alert">
          <p>This page is out of date. Reload it.</p>
          <button type="button" onClick={() => window.location.reload()}>
            Reload
          </button>
        </div>
      )}
      {notice !== null && <Notice words={notice} onClose={() => setState((before) => ({ ...before, notice: null }))} />}
    </>
  );
  return (
    <>
      {setup.phase === 'starting' ? (
        <Starting setup={setup} way={master ? { words: 'Cancel the game', onTap: () => setCancelling(true) } : { words: 'Your games', onTap: onGames }}>
          {above}
          {!master && <p className="note">This happens on {setup.gameMaster.username}’s device, and waits while its page is closed.</p>}
        </Starting>
      ) : (
        <OnlineSetup
          setup={withAhead(setup, ahead, user.id)}
          user={user}
          above={above}
          onSend={send}
          onGames={onGames}
          onCancel={() => setCancelling(true)}
          onTurnOff={() => {
            setLeaving(localFrom(withAhead(setup, ahead, user.id)));
            send({ type: 'setup.cancel' });
          }}
        />
      )}
      {cancelling && (
        <Ask
          question="Cancel this game?"
          no="Keep it"
          yes="Cancel the game"
          onNo={() => setCancelling(false)}
          onYes={() => {
            setCancelling(false);
            // Cancelled for good, even if "Play online" was turned off before and that did not get through.
            setLeaving(null);
            send({ type: 'setup.cancel' });
          }}
        >
          <p>It goes off the list for everyone, and cannot be started again.</p>
        </Ask>
      )}
    </>
  );
}

interface StartingProps {
  readonly setup: SetupState;
  readonly way: { readonly words: string; readonly onTap: () => void };
  readonly children: React.ReactNode;
}

/** From the game master's Start until the last computer has its tools. */
function Starting({ setup, way, children }: StartingProps) {
  const { seed, seats, board } = setup;
  const players = seats.length;
  const shown = useMemo(() => board ?? generateBoard(seed, players, DEFAULT_CONFIG), [board, seed, players]);
  const choosing = computerChoosing(setup);
  return (
    <ChoosingScreen
      seats={infoOf(setup)}
      tools={seats.map(({ tools }) => allOf(tools))}
      board={shown}
      choosing={board === null || choosing === undefined ? -1 : seats.indexOf(choosing)}
      way={way}
    >
      {children}
    </ChoosingScreen>
  );
}
