import { DEFAULT_CONFIG } from '@digdug/config';
import { type Action, canStartOver, endingIsAPass, type GameState, passEndsTheGame, playerOnTurn, roundOf } from '@digdug/core';
import { type CSSProperties, useMemo, useState } from 'react';

import { Excavator } from '../art/excavators.tsx';
import { Ask, Dialog } from '../Ask.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { drawingSize, middleOf } from '../board/geometry.ts';
import type { PlaySource, SeatInfo } from '../game/source.ts';
import { useGame } from '../game/useGame.ts';
import { digsNow, type Offer, offers } from '../game/view.ts';
import { nameOf } from '../game/words.ts';
import { EndCard } from './EndCard.tsx';
import { MarketRow, ToolsToGo } from './Rows.tsx';
import { PlayerCards } from './PlayerCards.tsx';
import { ToolsLeft } from './ToolsLeft.tsx';
import { TurnLog } from './TurnLog.tsx';
import { Zoomable } from './Zoomable.tsx';

const { hexes_across, notice_seconds } = DEFAULT_CONFIG.engineering.game_page;

type Open = 'menu' | 'log' | 'pass' | 'new game' | 'end';

interface Props {
  readonly source: PlaySource;
  /** Leaves this game and opens New game. */
  readonly onNewGame: () => void;
}

/**
 * A game being played. A tap digs or buys at once, since the turn can be started
 * over until it ends (Q51). Everything scrolls, so that nothing takes room from
 * the board (Q56): the players and the market above it, and both above and below
 * it the buttons that end a turn and, next to the board, everyone's tools that are
 * left for it (Q61). Only the board goes on sideways. It shows what the source has and
 * sends back what the player on turn does. What may be done, what it costs and
 * what came of it are all the rules engine's word (game/view.ts).
 */
export function PlayScreen({ source, onNewGame }: Props) {
  const view = useGame(source);
  const { state, steps } = view;
  const { seats } = source;
  const over = state.result !== null;
  /** The market spot tapped, while the player still has to say which of their tools goes for it. */
  const [buying, setBuying] = useState<number | null>(null);
  const [open, setOpen] = useState<Open | null>(over ? 'end' : null);
  // What was played before the page was opened is not shown again.
  const [openedOn] = useState(steps.at(-1));

  const digs = useMemo(() => digsNow(state), [state]);

  const play = (action: Action): void => {
    source.act(action);
    setBuying(null);
    setOpen(source.view().state.result === null ? null : 'end');
  };
  /** Buys the tool, or first asks which one goes. Tapping it again lets go of it. */
  const tapOffer = ({ spot, purchases }: Offer): void => {
    const atOnce = purchases.find(({ discard }) => discard === null);
    if (atOnce !== undefined) play(atOnce);
    else setBuying(buying === spot ? null : spot);
  };
  const last = steps.at(-1);
  const collected = last === openedOn ? [] : (last?.events ?? []).flatMap((event) => (event.type === 'nuggetCollected' ? [event] : []));

  const turnBar = over ? (
    <div className="turn-bar">
      <p>The game is over.</p>
      <button type="button" onClick={onNewGame}>
        New game
      </button>
      <button type="button" className="main" onClick={() => setOpen('end')}>
        Result
      </button>
    </div>
  ) : (
    <TurnBar
      state={state}
      seats={seats}
      onStartOver={() => {
        source.startOver();
        setBuying(null);
      }}
      onEndTurn={() => (endingIsAPass(state) ? setOpen('pass') : play({ type: 'endTurn' }))}
    />
  );
  const toolsLeft = !over && <ToolsLeft state={state} seats={seats} />;

  return (
    <>
      <main className="play">
        <header>
          <h1>Dig It Up</h1>
          <p>Round {roundOf(state)}</p>
          <button type="button" onClick={() => setOpen('menu')}>
            Menu
          </button>
        </header>
        <PlayerCards state={state} seats={seats} />

        <section>
          <h2>Market</h2>
          <MarketRow offers={offers(state)} chosen={buying} onTap={tapOffer} />
          {buying !== null && (
            <ToolsToGo tools={playerOnTurn(state).tools} onChoose={(discard) => play({ type: 'buy', spot: buying, discard })} />
          )}
        </section>

        {turnBar}
        {toolsLeft}
        <Zoomable screens={drawingSize(state.board).width / drawingSize({ ...state.board, width: hexes_across }).width}>
          <BoardView board={state.board} empty={state.empty} digs={digs} onTap={(hex) => digs.has(hex) && play({ type: 'dig', hex })}>
            {collected.map(({ hex, coins }) => {
              const { x, y } = middleOf(state.board, hex);
              return (
                <text key={`${steps.length}-${hex}`} className="gain" x={x} y={y}>
                  +{coins}
                </text>
              );
            })}
          </BoardView>
        </Zoomable>
        {toolsLeft}
        {turnBar}

        {open === 'menu' && (
          <Dialog title="Menu" className="menu-box" onClose={() => setOpen(null)}>
            <button type="button" onClick={() => setOpen('log')}>
              Turn log
            </button>
            <button type="button" onClick={() => (over ? onNewGame() : setOpen('new game'))}>
              New game
            </button>
            <button type="button" className="main" onClick={() => setOpen(null)}>
              Back to the game
            </button>
          </Dialog>
        )}
        {open === 'log' && <TurnLog view={view} source={source} onClose={() => setOpen(null)} />}
        {open === 'pass' && (
          <Ask question="Pass this turn?" no="Go back" yes="Pass" onNo={() => setOpen(null)} onYes={() => play({ type: 'endTurn' })}>
            <p>{nameOf(seats, state.onTurn)} has done nothing this turn, so ending it is a pass.</p>
            {passEndsTheGame(state) && <p>Everyone else has just passed too, so this ends the game.</p>}
          </Ask>
        )}
        {open === 'new game' && (
          <Ask question="Start a new game?" no="Keep playing" yes="New game" onNo={() => setOpen(null)} onYes={onNewGame}>
            <p>This game ends here, in round {roundOf(state)}, and cannot be brought back.</p>
          </Ask>
        )}
        {open === 'end' && <EndCard state={state} seats={seats} onClose={() => setOpen(null)} onNewGame={onNewGame} />}
      </main>
      {!over && <Notice key={state.turn.number} seat={seats[state.onTurn]} />}
    </>
  );
}

/** Whose turn begins, over the board for a moment (Q57). It fades by itself and takes no taps. */
function Notice({ seat }: { readonly seat: SeatInfo | undefined }) {
  if (seat === undefined) return null;
  const style: CSSProperties = { animationDuration: `${notice_seconds}s` };
  return (
    <p className="notice" role="status" style={style}>
      <Excavator picture={seat.picture} width={56} />
      {seat.name}’s turn
    </p>
  );
}

interface TurnBarProps {
  readonly state: GameState;
  readonly seats: readonly SeatInfo[];
  readonly onStartOver: () => void;
  readonly onEndTurn: () => void;
}

/** Whose turn it is, and the two buttons for the whole of it: start it over, or end it (Q51). */
function TurnBar({ state, seats, onStartOver, onEndTurn }: TurnBarProps) {
  return (
    <div className="turn-bar">
      <p>{nameOf(seats, state.onTurn)}’s turn</p>
      <button type="button" disabled={!canStartOver(state)} onClick={onStartOver}>
        Start over
      </button>
      <button type="button" className="main" onClick={onEndTurn}>
        {endingIsAPass(state) ? 'Pass' : 'End turn'}
      </button>
    </div>
  );
}
