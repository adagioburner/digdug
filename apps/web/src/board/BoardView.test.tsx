import { generateBoard } from '@digdug/boardgen';
import { ROCK_TYPES } from '@digdug/config';
import { cellAt, hexCount, hexId, nuggets } from '@digdug/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { configOf, START } from '../pages/settings.ts';
import { BoardView } from './BoardView.tsx';
import { fillOf, TextureDefinitions, TEXTURES } from './textures.tsx';

const BOARD = generateBoard('digdug', START.players, configOf(START));

describe('BoardView', () => {
  const drawn = renderToStaticMarkup(<BoardView board={BOARD} />);
  const hexes = [...drawn.matchAll(/<polygon ([^>]*)>/g)].map(([, attributes]) =>
    Object.fromEntries([...(attributes as string).matchAll(/([\w-]+)="([^"]*)"/g)].map(([, name, value]) => [name, value])),
  );

  it('draws each hex once, saying where it is and what it holds', () => {
    expect(hexes).toHaveLength(hexCount(BOARD));
    for (const { 'data-col': col, 'data-row': row, 'data-hex': hex, 'data-cell': cell, fill } of hexes) {
      expect(Number(hex)).toBe(hexId(BOARD, Number(col), Number(row)));
      expect(cell).toBe(cellAt(BOARD, Number(hex)));
      expect(fill).toBe(fillOf(cellAt(BOARD, Number(hex))));
    }
  });

  it('puts a lump of gold on every nugget and nowhere else', () => {
    expect(drawn.match(/<use href="#nugget"/g)).toHaveLength(nuggets(BOARD).length);
  });

  it('outlines what can be dug, by what it costs', () => {
    expect(drawn).not.toContain('class="digs"');
    const digging = renderToStaticMarkup(<BoardView board={BOARD} digs={new Map([[0, 0], [1, 1], [2, 0]])} />);
    const rings = (which: string): number => new RegExp(`class="${which}" d="([^"]*)"`).exec(digging)?.[1]?.match(/Z/g)?.length ?? 0;
    expect([rings('halo'), rings('free'), rings('paid')]).toEqual([3, 2, 1]);
  });

  it('outlines what was tapped', () => {
    expect(drawn).not.toContain('tapped-hexes');
    const tapped = renderToStaticMarkup(<BoardView board={BOARD} tapped={{ hex: 0, group: [0, 1] }} />);
    expect(tapped).toContain('tapped-hexes');
  });
});

describe('the textures', () => {
  const defined = renderToStaticMarkup(<TextureDefinitions />);

  it('give every rock a pattern, each with a colour of its own (Q29)', () => {
    for (const rock of ROCK_TYPES) expect(defined).toContain(`<pattern id="rock-${rock}"`);
    expect(new Set(ROCK_TYPES.map((rock) => TEXTURES[rock].colour)).size).toBe(ROCK_TYPES.length);
  });

  it('give every rock marks of its own, not only a colour', () => {
    const marks = ROCK_TYPES.map((rock) => renderToStaticMarkup(<svg>{TEXTURES[rock].marks}</svg>));
    expect(new Set(marks).size).toBe(ROCK_TYPES.length);
  });
});
