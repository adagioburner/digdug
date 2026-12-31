import type { Config } from '@digdug/config';
import { createRng } from '@digdug/core';

/**
 * A short mark of everything that decides how a board comes out and what a game
 * is played by. Two builds with the same stamp make the same board from a seed,
 * so the server refuses a board that comes with another (GDD §11.8).
 */
export function stampOf({ game, engineering }: Config): string {
  const rng = createRng(inOrder([game, engineering.boardgen]));
  return [rng.nextUint32(), rng.nextUint32()].map((word) => word.toString(16).padStart(8, '0')).join('');
}

/** As JSON with the keys of every object in order. */
function inOrder(value: unknown): string {
  return JSON.stringify(value, (_, inner: unknown) =>
    inner !== null && typeof inner === 'object' && !Array.isArray(inner)
      ? Object.fromEntries(Object.entries(inner).sort(([a], [b]) => (a < b ? -1 : 1)))
      : inner,
  );
}
