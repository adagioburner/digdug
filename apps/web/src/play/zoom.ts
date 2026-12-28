import type { Range } from '@digdug/config';

/** A place on the screen, in its pixels. */
export interface Place {
  readonly x: number;
  readonly y: number;
}

/** Where the board lies on the screen: its zoom, and its top left corner. */
export interface Lie {
  /** 1 is the size the board opens at. */
  readonly zoom: number;
  readonly corner: Place;
}

/** Two fingers on the board: the middle between them, and how far apart they are. */
export interface Fingers {
  readonly middle: Place;
  readonly apart: number;
}

/** From where the whole width of the board is on the screen, or from 1 if it is there already, to the closest it goes. */
export function zoomRange(widthAtOne: number, screen: number, max: number): Range {
  return { min: Math.min(1, screen / widthAtOne), max };
}

/** The board zoomed `times`, no further than it goes, with what lay at one place of the screen now at another. */
export function zoomed({ zoom, corner }: Lie, times: number, from: Place, to: Place, { min, max }: Range): Lie {
  const next = Math.min(max, Math.max(min, zoom * times));
  const grown = next / zoom;
  return { zoom: next, corner: { x: to.x - (from.x - corner.x) * grown, y: to.y - (from.y - corner.y) * grown } };
}

export function fingers(a: Place, b: Place): Fingers {
  return { middle: { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 }, apart: Math.hypot(a.x - b.x, a.y - b.y) };
}
