import { ROCK_TYPES } from '@digdug/config';
import { type Board, type Cell, NUGGET } from '@digdug/core';

import { CORNER, hexPoints, middleOf } from './geometry.ts';
import { fillOf, Nugget } from './textures.tsx';

const ONE_HEX: Board = { width: 1, height: 1, lowerColumns: 'even', cells: [NUGGET] };

/** One hex of a rock, or of gold, to go beside its name. */
export function Swatch({ cell }: { readonly cell: Cell }) {
  // The board leaves room for lowered columns; one hex on its own has none.
  const height = Math.sqrt(3) * CORNER;
  return (
    <svg className="swatch" viewBox={`0 0 ${2 * CORNER} ${height}`} width={CORNER * 1.8} aria-hidden="true">
      <polygon points={hexPoints(ONE_HEX, 0)} fill={fillOf(cell)} />
      {cell === NUGGET && <Nugget {...middleOf(ONE_HEX, 0)} />}
    </svg>
  );
}

/** Which texture is which. Where the rocks lie in layers, it says that this is their order. */
export function BoardKey({ byDepth }: { readonly byDepth: boolean }) {
  return (
    <section>
      <h2>What is what</h2>
      {byDepth && <p className="note">The rocks in their order, from the top of the board down.</p>}
      <ul className="key">
        {[...ROCK_TYPES, NUGGET].map((cell) => (
          <li key={cell}>
            <Swatch cell={cell as Cell} />
            {cell === NUGGET ? `gold ${NUGGET}` : cell}
          </li>
        ))}
      </ul>
    </section>
  );
}
