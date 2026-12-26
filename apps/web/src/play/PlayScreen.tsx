import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { type Action, endingIsAPass, type GameState, type HexId, passEndsTheGame, playerOnTurn, roundOf } from '@digdug/core';
import { type CSSProperties, useMemo, useState } from 'react';

import { Excavator } from '../art/excavators.tsx';
import { Ask, Dialog } from '../Ask.tsx';
import { BoardView } from '../board/BoardView.tsx';
import { middleOf } from '../board/geometry.ts';
import type { PlaySource, SeatInfo } from '../game/source.ts';
import { useGame } from '../game/useGame.ts';
import { digsNow, nextDigs, offers, rockCosts, sightOf } from '../game/view.ts';
import { aboutHex, aboutOffer, aboutRock, nameOf } from '../game/words.ts';
import { EndCard } from './EndCard.tsx';
import { MarketRow, RockRow, ToolsToGo } from './Rows.tsx';
import { PlayerCards } from './PlayerCards.tsx';
import { TurnLog } from './TurnLog.tsx';

const { notice_seconds } = DEFAULT_CONFIG.engineering.game_page;

/** What the player on turn has tapped, and is told about before anything is done (Q51). */
type Chosen =
  | { readonly what: 'hex'; readonly hex: HexId }
  | { readonly what: 'rock'; readonly rock: RockType }
  /** `discard` is the tool to get rid of, once one is chosen where one has to go. */
  | { readonly what: 'offer'; readonly spot: number; readonly discard: number | null };

type Open = 'menu' | 'log' | 'pass' | 'new game' | 'end';

interface Props {
  readonly source: PlaySource;
  /** Leaves this game and opens New game. */
  readonly onNewGame: () => void;
}

/**
 * A game being played (Q56). It shows what the source has and sends back what
 * the player on turn does. What may be done, what it costs and what came of it
 * are all the rules engine's word (game/view.ts).
 */
export function PlayScreen({ source, onNewGame }: Props) {
  const view = useGame(source);
  const { state, steps } = view;
  const { seats } = source;
  const over = state.result !== null;
  const [chosen, setChosen] = useState<Chosen | null>(null);
  const [open, setOpen] = useState<Open | null>(over ? 'end' : null);
  // What was played before the page was opened is not shown again.
  const [opened] = useState(steps.length);

  const diggable = useMemo(() => new Set(digsNow(state)), [state]);
  const marked = useMemo(() => nextDigs(state), [state]);

  const play = (action: Action): void => {
    source.act(action);
    setChosen(null);
    setOpen(source.view().state.result === null ? null : 'end');
  };
  const last = steps.length > opened ? steps.at(-1) : undefined;
  const collected = last?.events.flatMap((event) => (event.type === 'nuggetCollected' ? [event] : [])) ?? [];

  return (
    <main className="play">
      <h1 className="unseen">Dig It Up</h1>
      <div className="play-top">
        <div className="cards-line">
          <PlayerCards state={state} seats={seats} />
          <button type="button" className="menu" onClick={() => setOpen('menu')}>
            Menu
          </button>
        </div>
        <RockRow
          costs={rockCosts(state)}
          over={over}
          chosen={chosen?.what === 'rock' ? chosen.rock : null}
          onChoose={(rock) => setChosen({ what: 'rock', rock })}
        />
      </div>

      <div className="play-board">
        <BoardView
          board={state.board}
          empty={state.empty}
          diggable={diggable}
          marked={marked}
          tapped={chosen?.what === 'hex' ? { hex: chosen.hex, group: [chosen.hex] } : undefined}
          onTap={(hex) => setChosen({ what: 'hex', hex })}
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
      </div>

      <div className="play-bottom">
        <MarketRow
          offers={offers(state)}
          over={over}
          chosen={chosen?.what === 'offer' ? chosen.spot : null}
          onChoose={(spot) => setChosen({ what: 'offer', spot, discard: null })}
        />
        <ActionBar
          state={state}
          seats={seats}
          chosen={chosen}
          onChoose={setChosen}
          onPlay={play}
          onEndTurn={() => (endingIsAPass(state) ? setOpen('pass') : play({ type: 'endTurn' }))}
          onResult={() => setOpen('end')}
          onNewGame={onNewGame}
        />
      </div>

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

interface ActionBarProps {
  readonly state: GameState;
  readonly seats: readonly SeatInfo[];
  readonly chosen: Chosen | null;
  readonly onChoose: (chosen: Chosen) => void;
  readonly onPlay: (action: Action) => void;
  readonly onEndTurn: () => void;
  readonly onResult: () => void;
  readonly onNewGame: () => void;
}

/** What is chosen, in words, and the buttons that do it. */
function ActionBar({ state, seats, chosen, onChoose, onPlay, onEndTurn, onResult, onNewGame }: ActionBarProps) {
  if (state.result !== null) {
    return (
      <div className="action">
        <p>
          <strong>The game is over.</strong>
        </p>
        <button type="button" onClick={onNewGame}>
          New game
        </button>
        <button type="button" className="main" onClick={onResult}>
          Result
        </button>
      </div>
    );
  }

  const seat = seats[state.onTurn];
  const offer = chosen?.what === 'offer' ? offers(state)[chosen.spot] : undefined;
  const purchase = offer?.purchases.find(({ discard }) => chosen?.what === 'offer' && discard === chosen.discard);
  const toGo = offer !== undefined && offer.purchases.some(({ discard }) => discard !== null);
  const { what, more } = wordsFor(state, seats, chosen);
  const canDig = chosen?.what === 'hex' && digsNow(state).includes(chosen.hex);

  return (
    <>
      {toGo && chosen?.what === 'offer' && (
        <ToolsToGo tools={playerOnTurn(state).tools} chosen={chosen.discard} onChoose={(discard) => onChoose({ ...chosen, discard })} />
      )}
      <div className="action">
        {seat && <Excavator picture={seat.picture} width={44} />}
        <p aria-live="polite">
          <strong>{what}</strong>
          <span>{more}</span>
        </p>
        {canDig && (
          <button type="button" className="main" onClick={() => onPlay({ type: 'dig', hex: chosen.hex })}>
            Dig
          </button>
        )}
        {offer !== undefined && offer.purchases.length > 0 && (
          <button type="button" className="main" disabled={purchase === undefined} onClick={() => purchase && onPlay(purchase)}>
            Buy
          </button>
        )}
        <button type="button" onClick={onEndTurn}>
          {endingIsAPass(state) ? 'Pass' : 'End turn'}
        </button>
      </div>
    </>
  );
}

/** The line for what is chosen, or for nothing chosen yet. */
function wordsFor(state: GameState, seats: readonly SeatInfo[], chosen: Chosen | null): { readonly what: string; readonly more: string } {
  switch (chosen?.what) {
    case 'hex':
      return aboutHex(sightOf(state, chosen.hex), state, seats);
    case 'rock': {
      const cost = rockCosts(state).find(({ rock }) => rock === chosen.rock);
      if (cost !== undefined) return aboutRock(cost, state, seats);
      break;
    }
    case 'offer': {
      const offer = offers(state)[chosen.spot];
      if (offer !== undefined) return aboutOffer(offer);
      break;
    }
  }
  return { what: nameOf(seats, state.onTurn), more: 'Tap a hex to dig, or a tool to buy.' };
}
