import { allHexes, type Board, cellAt, colOf, type HexId, NUGGET, rowOf } from '@digdug/core';
import { memo, type MouseEvent, type ReactNode, type Ref } from 'react';

import { drawingSize, hexPoints, middleOf, outline } from './geometry.ts';
import { EMPTY_FILL, fillOf, Nugget } from './textures.tsx';

const NOTHING_EMPTY: readonly boolean[] = [];
const NO_HEXES: ReadonlySet<HexId> = new Set();

interface Props {
  readonly board: Board;
  /** For each hex, whether it has been cleared. A board nobody digs in has none. */
  readonly empty?: readonly boolean[];
  /** Hexes that can be dug now. Each says so in its markup, and nothing is drawn for it. */
  readonly diggable?: ReadonlySet<HexId>;
  /** Hexes to mark with a line of their own. */
  readonly marked?: readonly HexId[];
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
export function BoardView({ board, empty = NOTHING_EMPTY, diggable = NO_HEXES, marked = [], tapped, onTap, ref, children }: Props) {
  const { width, height } = drawingSize(board);
  const sides = marked.map((hex) => outline(board, [hex])).join('');

  const tap = (event: MouseEvent<SVGSVGElement>): void => {
    const hex = (event.target as SVGElement).dataset['hex'];
    if (hex !== undefined) onTap?.(Number(hex));
  };

  return (
    <svg ref={ref} className="board-view" viewBox={`0 0 ${width} ${height}`} onClick={tap} role="img" aria-label="The board">
      <Hexes board={board} empty={empty} diggable={diggable} />
      {marked.length > 0 && (
        <g className="marked-hexes">
          <path className="halo" d={sides} />
          <path d={sides} />
        </g>
      )}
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

type HexesProps = Required<Pick<Props, 'board' | 'empty' | 'diggable'>>;

/** The hexes themselves. They stay as they are when only what is marked or tapped changes. */
const Hexes = memo(function Hexes({ board, empty, diggable }: HexesProps) {
  return (
    <g className="hexes">
      {allHexes(board).map((hex) => (
        <Hex key={hex} board={board} hex={hex} isEmpty={empty[hex] === true} canDig={diggable.has(hex)} />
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
  readonly canDig: boolean;
}

/** One hex. After a dig only the few that changed are drawn again. */
const Hex = memo(function Hex({ board, hex, isEmpty, canDig }: HexProps) {
  const cell = cellAt(board, hex);
  return (
    <polygon
      points={hexPoints(board, hex)}
      fill={isEmpty ? EMPTY_FILL : fillOf(cell)}
      data-hex={hex}
      data-col={colOf(board, hex)}
      data-row={rowOf(board, hex)}
      data-cell={isEmpty ? 'empty' : cell}
      data-dig={canDig ? '' : undefined}
    />
  );
});
