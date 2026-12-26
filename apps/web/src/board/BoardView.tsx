import { allHexes, type Board, cellAt, colOf, type HexId, NUGGET, rowOf } from '@digdug/core';
import { memo, type MouseEvent, type Ref } from 'react';

import { drawingSize, hexPoints, middleOf, outline } from './geometry.ts';
import { fillOf, Nugget } from './textures.tsx';

interface Props {
  readonly board: Board;
  /** The hex that was tapped, and the hexes to outline with it. */
  readonly tapped?: { readonly hex: HexId; readonly group: readonly HexId[] } | undefined;
  readonly onTap?: (hex: HexId) => void;
  readonly ref?: Ref<SVGSVGElement>;
}

/**
 * The board as a drawing, as wide as the room it is given (docs/STACK.md says
 * why SVG). It draws and reports taps, and knows nothing of the game's rules.
 */
export function BoardView({ board, tapped, onTap, ref }: Props) {
  const { width, height } = drawingSize(board);

  const tap = (event: MouseEvent<SVGSVGElement>): void => {
    const hex = (event.target as SVGElement).dataset['hex'];
    if (hex !== undefined) onTap?.(Number(hex));
  };

  return (
    <svg ref={ref} className="board-view" viewBox={`0 0 ${width} ${height}`} onClick={tap} role="img" aria-label="The board">
      <Hexes board={board} />
      {tapped && (
        <g className="tapped-hexes">
          <path className="halo" d={outline(board, tapped.group)} />
          <path d={outline(board, tapped.group)} />
          <polygon points={hexPoints(board, tapped.hex)} />
        </g>
      )}
    </svg>
  );
}

/** The hexes themselves. They stay as they are when only the tapped hex changes. */
const Hexes = memo(function Hexes({ board }: { readonly board: Board }) {
  return (
    <g className="hexes">
      {allHexes(board).map((hex) => {
        const cell = cellAt(board, hex);
        return (
          <polygon
            key={hex}
            points={hexPoints(board, hex)}
            fill={fillOf(cell)}
            data-hex={hex}
            data-col={colOf(board, hex)}
            data-row={rowOf(board, hex)}
            data-cell={cell}
          />
        );
      })}
      <g className="nuggets">
        {allHexes(board)
          .filter((hex) => cellAt(board, hex) === NUGGET)
          .map((hex) => (
            <Nugget key={hex} {...middleOf(board, hex)} />
          ))}
      </g>
    </g>
  );
});
