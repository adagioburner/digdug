/**
 * A whole number from 0 up to but not including `count`, each as likely as the
 * others. It is passed to whatever draws, so that a test can decide it.
 */
export type Draw = (count: number) => number;

/** Draws from the browser's secure random source, which nobody can foresee (GDD §11.1). */
export const secureDraw: Draw = (count) => {
  // The numbers past the last whole multiple of `count` would favour the first ones, so they are drawn again.
  const limit = 2 ** 32 - (2 ** 32 % count);
  const held = new Uint32Array(1);
  do {
    crypto.getRandomValues(held);
  } while ((held[0] as number) >= limit);
  return (held[0] as number) % count;
};

const SOUNDS = ['ba', 'da', 'di', 'do', 'ga', 'go', 'ka', 'ki', 'ko', 'la', 'lo', 'lu', 'ma', 'mi', 'mo', 'na', 'ni', 'pa'];

function word(syllables: number, draw: Draw): string {
  return Array.from({ length: syllables }, () => SOUNDS[draw(SOUNDS.length)]).join('');
}

/** A new seed for a board, short enough to read out: three syllables, such as `kodami`. */
export function anotherSeed(draw: Draw = secureDraw): string {
  return word(3, draw);
}

/** A new seed for a game's market: 34 million of them, so that knowing a few games tells nothing about the next. */
export function newMarketSeed(draw: Draw = secureDraw): string {
  return word(6, draw);
}
