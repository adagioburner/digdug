import { allHexes, type Board, cellAt, colOf, type HexId, NUGGET, rowOf } from '@digdug/core';
import { memo, type MouseEvent, type ReactNode, type Ref } from 'react';

import { drawingSize, hexPoints, middleOf, outline, rings } from './geometry.ts';
import { EMPTY_FILL, fillOf, Nugget } from './textures.tsx';

const NOTHING_EMPTY: readonly boolean[] = [];
const NO_DIGS: ReadonlyMap<HexId, number> = new Map();

interface Props {
  readonly board: Board;
  /** For each hex, whether it has been cleared. A board nobody digs in has none. */
  readonly empty?: readonly boolean[];
  /** The hexes that can be dug now, and what each costs. They are outlined, in one colour if free and in another if not. */
  readonly digs?: ReadonlyMap<HexId, number>;
  /** The hex that was tapped, and the hexes to outline with it. */
  readonly tapped?: { readonly hex: HexId; readonly group: readonly HexId[] } | undefined;
  readonly onTap?: (hex: HexId) => void;
  readonly ref?: Ref<SVGSVGElement>;
  /** Drawn on top, in the drawing's own units. */
  readonly children?: ReactNode;
}

/**
 * The board as a drawing, as wide as the room it is given (docs/STACK.md says
 * why SVG). It draws and reports taps, and knows nothing of the game's rules.
 */
export function BoardView({ board, empty = NOTHING_EMPTY, digs = NO_DIGS, tapped, onTap, ref, children }: Props) {
  const { width, height } = drawingSize(board);

  const tap = (event: MouseEvent<SVGSVGElement>): void => {
    const hex = (event.target as SVGElement).dataset['hex'];
    if (hex !== undefined) onTap?.(Number(hex));
  };

  return (
    <svg ref={ref} className="board-view" viewBox={`0 0 ${width} ${height}`} onClick={tap} role="img" aria-label="The board">
      <Hexes board={board} empty={empty} digs={digs} />
      {digs.size > 0 && <Outlines board={board} digs={digs} />}
      {tapped && (
        <g className="tapped-hexes">
          <path className="halo" d={outline(board, tapped.group)} />
          <path d={outline(board, tapped.group)} />
          <polygon points={hexPoints(board, tapped.hex)} />
        </g>
      )}
      {children}
    </svg>
  );
}

/** The outlines of the hexes that can be dug (Q55): inside each hex, so that two colours side by side stay apart. */
const Outlines = memo(function Outlines({ board, digs }: Required<Pick<Props, 'board' | 'digs'>>) {
  const costing = (wanted: (cost: number) => boolean): string =>
    rings(board, [...digs].flatMap(([hex, cost]) => (wanted(cost) ? [hex] : [])), 0.86);
  const [free, paid] = [costing((cost) => cost === 0), costing((cost) => cost > 0)];
  return (
    <g className="digs">
      <path className="halo" d={free + paid} />
      <path className="free" d={free} />
      <path className="paid" d={paid} />
    </g>
  );
});

type HexesProps = Required<Pick<Props, 'board' | 'empty' | 'digs'>>;

/** The hexes themselves. They stay as they are when only what is marked or tapped changes. */
const Hexes = memo(function Hexes({ board, empty, digs }: HexesProps) {
  return (
    <g className="hexes">
      {allHexes(board).map((hex) => (
        <Hex key={hex} board={board} hex={hex} isEmpty={empty[hex] === true} cost={digs.get(hex)} />
      ))}
      <g className="nuggets">
        {allHexes(board)
          .filter((hex) => cellAt(board, hex) === NUGGET && empty[hex] !== true)
          .map((hex) => (
            <Nugget key={hex} {...middleOf(board, hex)} />
          ))}
      </g>
    </g>
  );
});

interface HexProps {
  readonly board: Board;
  readonly hex: HexId;
  readonly isEmpty: boolean;
  /** What digging it costs now, if it can be dug. */
  readonly cost: number | undefined;
}

/** One hex. After a dig only the few that changed are drawn again. */
const Hex = memo(function Hex({ board, hex, isEmpty, cost }: HexProps) {
  const cell = cellAt(board, hex);
  return (
    <polygon
      points={hexPoints(board, hex)}
      fill={isEmpty ? EMPTY_FILL : fillOf(cell)}
      data-hex={hex}
      data-col={colOf(board, hex)}
      data-row={rowOf(board, hex)}
      data-cell={isEmpty ? 'empty' : cell}
      data-dig={cost}
    />
  );
});
