import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { type Action, canStartOver, endingIsAPass, type GameState, type HexId, passEndsTheGame, playerOnTurn, roundOf } from '@digdug/core';
import { type CSSProperties, type ReactNode, useMemo, useState } from 'react';

import { Excavator } from '../art/excavators.tsx';
import { Ask, Dialog } from '../Ask.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { middleOf } from '../board/geometry.ts';
import type { PlaySource, SeatInfo } from '../game/source.ts';
import { useGame } from '../game/useGame.ts';
import { digsNow, nextDigs, type Offer, offers, type RockCost, rockCosts } from '../game/view.ts';
import { aboutOffer, aboutRock, nameOf } from '../game/words.ts';
import { EndCard } from './EndCard.tsx';
import { HexNote } from './HexNote.tsx';
import { MarketRow, RockRow, ToolsToGo } from './Rows.tsx';
import { PlayerCards } from './PlayerCards.tsx';
import { TurnLog } from './TurnLog.tsx';

const { notice_seconds } = DEFAULT_CONFIG.engineering.game_page;

/** What the player on turn has tapped, and is told about before anything is done (Q51). */
type Chosen = { readonly what: 'hex'; readonly hex: HexId } | { readonly what: 'rock'; readonly rock: RockType } | ChosenOffer;

interface ChosenOffer {
  readonly what: 'offer';
  readonly spot: number;
  /** The tool to get rid of, once one is chosen where one has to go. */
  readonly discard: number | null;
}

/** Which hex, rock or spot it is. */
const keyOf = (chosen: Chosen): HexId | RockType => (chosen.what === 'hex' ? chosen.hex : chosen.what === 'rock' ? chosen.rock : chosen.spot);

type Open = 'menu' | 'log' | 'pass' | 'new game' | 'end';

interface Props {
  readonly source: PlaySource;
  /** Leaves this game and opens New game. */
  readonly onNewGame: () => void;
}

/**
 * A game being played. Everything on it scrolls, so that nothing takes room from
 * the board (Q56): the players, the market and the costs above it, and the
 * buttons that end a turn both above and below. It shows what the source has and
 * sends back what the player on turn does. What may be done, what it costs and
 * what came of it are all the rules engine's word (game/view.ts).
 */
export function PlayScreen({ source, onNewGame }: Props) {
  const view = useGame(source);
  const { state, steps } = view;
  const { seats } = source;
  const over = state.result !== null;
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [open, setOpen] = useState<Open | null>(over ? 'end' : null);
  // What was played before the page was opened is not shown again.
  const [openedOn] = useState(steps.at(-1));

  const diggable = useMemo(() => new Set(digsNow(state)), [state]);
  const marked = useMemo(() => nextDigs(state), [state]);

  const play = (action: Action): void => {
    source.act(action);
    setChosen(null);
    setOpen(source.view().state.result === null ? null : 'end');
  };
  /** Tapping what is chosen already lets go of it. */
  const choose = (next: Chosen): void => {
    const same = chosen !== null && chosen.what === next.what && keyOf(chosen) === keyOf(next);
    setChosen(same ? null : next);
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
        setChosen(null);
      }}
      onEndTurn={() => (endingIsAPass(state) ? setOpen('pass') : play({ type: 'endTurn' }))}
    />
  );

  return (
    <main className="play">
      <header>
        <h1>Dig It Up</h1>
        <p>Round {roundOf(state)}</p>
        <button type="button" onClick={() => setOpen('menu')}>
          Menu
        </button>
      </header>
      <PlayerCards state={state} seats={seats} />
      {turnBar}

      <section>
        <h2>Market</h2>
        <MarketRow
          offers={offers(state)}
          over={over}
          chosen={chosen?.what === 'offer' ? chosen.spot : null}
          onChoose={(spot) => choose({ what: 'offer', spot, discard: null })}
        />
        {chosen?.what === 'offer' && <Purchase state={state} chosen={chosen} onChoose={setChosen} onBuy={play} />}
      </section>

      <section>
        <h2>Cost of a dig</h2>
        <RockRow
          costs={rockCosts(state)}
          over={over}
          chosen={chosen?.what === 'rock' ? chosen.rock : null}
          onChoose={(rock) => choose({ what: 'rock', rock })}
        />
        {chosen?.what === 'rock' && <Words {...wordsOfRock(chosen.rock, rockCosts(state), state, seats)} />}
      </section>

      <div className="play-board">
        <BoardView
          board={state.board}
          empty={state.empty}
          diggable={diggable}
          marked={marked}
          tapped={chosen?.what === 'hex' ? { hex: chosen.hex, group: [chosen.hex] } : undefined}
          onTap={(hex) => choose({ what: 'hex', hex })}
        >
          {collected.map(({ hex, coins }) => {
            const { x, y } = middleOf(state.board, hex);
            return (
              <text key={`${steps.length}-${hex}`} className="gain" x={x} y={y}>
                +{coins}
              </text>
            );
          })}
        </BoardView>
        {chosen?.what === 'hex' && (
          <HexNote state={state} seats={seats} hex={chosen.hex} onDig={() => play({ type: 'dig', hex: chosen.hex })} />
        )}
      </div>
      {turnBar}

      {!over && <Notice key={state.turn.number} seat={seats[state.onTurn]} />}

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
  const seat = seats[state.onTurn];
  return (
    <div className="turn-bar">
      <p>
        {seat && <Excavator picture={seat.picture} width={36} />}
        <span>{nameOf(seats, state.onTurn)}’s turn</span>
      </p>
      <button type="button" disabled={!canStartOver(state)} onClick={onStartOver}>
        Start over
      </button>
      <button type="button" className="main" onClick={onEndTurn}>
        {endingIsAPass(state) ? 'Pass' : 'End turn'}
      </button>
    </div>
  );
}

interface PurchaseProps {
  readonly state: GameState;
  readonly chosen: ChosenOffer;
  readonly onChoose: (chosen: ChosenOffer) => void;
  readonly onBuy: (action: Action) => void;
}

/** The market tool that was tapped: what it costs, which tool goes if one has to, and Buy. */
function Purchase({ state, chosen, onChoose, onBuy }: PurchaseProps) {
  const offer: Offer | null | undefined = offers(state)[chosen.spot];
  if (offer === null || offer === undefined) return null;
  const { purchases } = offer;
  const purchase = purchases.find(({ discard }) => discard === chosen.discard);
  return (
    <>
      <Words {...aboutOffer(offer)}>
        {purchases.length > 0 && (
          <button type="button" className="main" disabled={purchase === undefined} onClick={() => purchase && onBuy(purchase)}>
            Buy
          </button>
        )}
      </Words>
      {purchases.some(({ discard }) => discard !== null) && (
        <ToolsToGo tools={playerOnTurn(state).tools} chosen={chosen.discard} onChoose={(discard) => onChoose({ ...chosen, discard })} />
      )}
    </>
  );
}

/** A line about what was tapped, with what can be done about it. */
function Words({ what, more, children }: { readonly what: string; readonly more: string; readonly children?: ReactNode }) {
  return (
    <div className="words">
      <p aria-live="polite">
        <strong>{what}</strong>
        <span>{more}</span>
      </p>
      {children}
    </div>
  );
}

function wordsOfRock(rock: RockType, costs: readonly RockCost[], state: GameState, seats: readonly SeatInfo[]): { readonly what: string; readonly more: string } {
  const cost = costs.find((each) => each.rock === rock);
  return cost === undefined ? { what: rock, more: '' } : aboutRock(cost, state, seats);
}
