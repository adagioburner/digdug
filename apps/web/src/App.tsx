import { clusterAt, columnsOf, generateBoard, stepsToNearestNugget } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import { type Board, colOf, type HexId, NUGGET, rowOf } from '@digdug/core';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';

import { BoardKey, BoardNumbers, ManyBoards } from './board/BoardNumbers.tsx';
import { BoardView } from './board/BoardView.tsx';
import { CORNER, drawingSize } from './board/geometry.ts';
import { TextureDefinitions } from './board/textures.tsx';
import { Choice } from './Choice.tsx';
import { Build, Numbers } from './Numbers.tsx';
import { addressOf, anotherSeed, configOf, OFFERED, type Settings, settingsFrom } from './settings.ts';

const LAYERS = ['Sharp', 'Medium', 'Loose'];

/**
 * The board page: any seed's board, for any number of players, and what about
 * it is still Andrei's to judge by looking (phase 1 of
 * docs/IMPLEMENTATION_PLAN.md). Nothing on it can be played.
 */
export function App() {
  const [settings, setSettings] = useState(() => settingsFrom(window.location.search));
  const change = (changes: Partial<Settings>): void => {
    const next = { ...settings, ...changes };
    setSettings(next);
    // The address always shows what is on the page, so it can be sent as it is.
    window.history.replaceState(null, '', addressOf(next));
  };

  // Typing a seed stays quick on a slow phone: the board may lag a keystroke.
  const shown = useDeferredValue(settings);
  const { seed, players, nuggets, layers } = shown;
  const config = useMemo(() => configOf({ nuggets, layers }), [nuggets, layers]);
  const board = useMemo(() => generateBoard(seed, players, config), [seed, players, config]);

  return (
    <main>
      <TextureDefinitions />
      <header>
        <h1>Dig It Up</h1>
        <p>A board to look at, made from the seed below. Nothing on it can be played yet.</p>
      </header>

      <form onSubmit={(event) => event.preventDefault()}>
        <div className="seed">
          <label htmlFor="seed">Seed</label>
          <input
            id="seed"
            value={settings.seed}
            onChange={(event) => change({ seed: event.target.value })}
            autoCapitalize="none"
            autoComplete="off"
            spellCheck={false}
          />
          <button type="button" onClick={() => change({ seed: anotherSeed() })}>
            Another board
          </button>
        </div>
        <Choice
          legend="Players"
          note={`The board is ${board.height} hexes deep for ${players} players. That is a first guess: the real depths will come from measuring played games.`}
          offered={OFFERED.players}
          chosen={settings.players}
          onChoose={(value) => change({ players: value })}
        />
        <details>
          <summary>More to try</summary>
          <Choice
            legend="Nuggets, steps apart"
            offered={OFFERED.nuggets}
            chosen={settings.nuggets}
            onChoose={(value) => change({ nuggets: value })}
          />
          <Choice
            legend="Layers of rock"
            offered={OFFERED.layers}
            words={LAYERS}
            chosen={settings.layers}
            onChoose={(value) => change({ layers: value })}
          />
        </details>
      </form>

      <section className="board">
        <BoardOnScreen board={board} />
      </section>
      <BoardKey />
      <BoardNumbers board={board} players={players} config={config} />
      <ManyBoards key={addressOf({ ...shown, seed: '' })} players={players} config={config} />
      <Numbers />
      <footer>
        <Build />
      </footer>
    </main>
  );
}

/** The board as wide as the screen, how big its hexes come out, and what was tapped. */
function BoardOnScreen({ board }: { readonly board: Board }) {
  const [tap, setTap] = useState<{ readonly board: Board; readonly hex: HexId }>();
  const drawing = useRef<SVGSVGElement>(null);
  const width = useWidth(drawing);

  // A tap belongs to the board it was made on, and goes when another replaces it.
  const hex = tap?.board === board ? tap.hex : undefined;
  const cluster = hex === undefined ? undefined : clusterAt(board, hex);
  const scale = (width / drawingSize(board).width) * CORNER;

  return (
    <>
      <BoardView
        ref={drawing}
        board={board}
        tapped={hex === undefined ? undefined : { hex, group: cluster?.hexes ?? [hex] }}
        onTap={(at) => setTap({ board, hex: at })}
      />
      <p className="tapped" aria-live="polite">
        {hex === undefined ? 'Tap a hex to see what it is.' : <Tapped board={board} hex={hex} />}
      </p>
      {width > 0 && (
        <p className="hex-size">
          On this screen a hex is {Math.round(2 * scale)} px wide and {Math.round(Math.sqrt(3) * scale)} px tall.
        </p>
      )}
    </>
  );
}

/** What a hex holds, in words, with its column and row counted from 1. */
function Tapped({ board, hex }: { readonly board: Board; readonly hex: HexId }) {
  const place = `Column ${colOf(board, hex) + 1}, row ${rowOf(board, hex) + 1}`;
  const cluster = clusterAt(board, hex);
  if (cluster === undefined) {
    const steps = stepsToNearestNugget(board, hex);
    return (
      <>
        {place}: <strong>gold {NUGGET}</strong>, worth {DEFAULT_CONFIG.game.nugget_reward} coins.
        {steps !== undefined && ` The nearest other is ${steps} steps away.`}
      </>
    );
  }
  const { length } = cluster.hexes;
  return (
    <>
      {place}: <strong>{cluster.rock}</strong>.{' '}
      {length === 1
        ? 'It is on its own.'
        : `Its cluster has ${length} hexes and stands in ${columnsOf(cluster)} of the ${board.width} columns.`}
    </>
  );
}

/** How wide an element is on the screen, in CSS pixels, kept up as it changes. */
function useWidth(ref: { readonly current: Element | null }): number {
  const [width, setWidth] = useState(0);
  useEffect(() => {
    const element = ref.current;
    if (element === null) return;
    const observer = new ResizeObserver(() => setWidth(element.getBoundingClientRect().width));
    observer.observe(element);
    return () => observer.disconnect();
  }, [ref]);
  return width;
}
