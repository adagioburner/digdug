import { describe, expect, it } from 'vitest';

import { fingers, zoomed, zoomRange } from './zoom.ts';

const RANGE = { min: 0.5, max: 2 };
const LIE = { zoom: 1, corner: { x: -100, y: 200 } };

/** Which point of the board lies at a place of the screen, in the board's own size at zoom 1. */
const under = ({ zoom, corner }: typeof LIE, { x, y }: { x: number; y: number }) => ({ x: (x - corner.x) / zoom, y: (y - corner.y) / zoom });

describe('zoomed', () => {
  it('keeps what is under the fingers under them, wherever they go', () => {
    const from = { x: 120, y: 340 };
    for (const times of [0.7, 1, 1.6]) {
      for (const to of [from, { x: 60, y: 400 }]) {
        const after = zoomed(LIE, times, from, to, RANGE);
        expect(after.zoom).toBeCloseTo(times);
        expect(under(after, to).x).toBeCloseTo(under(LIE, from).x);
        expect(under(after, to).y).toBeCloseTo(under(LIE, from).y);
      }
    }
  });

  it('stops at both ends, and still keeps the place', () => {
    const at = { x: 50, y: 250 };
    for (const [times, end] of [[10, RANGE.max], [0.01, RANGE.min]] as const) {
      const after = zoomed(LIE, times, at, at, RANGE);
      expect(after.zoom).toBe(end);
      expect(under(after, at).x).toBeCloseTo(under(LIE, at).x);
    }
  });
});

describe('zoomRange', () => {
  it('goes out to where the whole width shows, and never makes a board that fits smaller', () => {
    expect(zoomRange(700, 350, 2)).toEqual({ min: 0.5, max: 2 });
    expect(zoomRange(350, 350, 2)).toEqual({ min: 1, max: 2 });
    expect(zoomRange(350, 1200, 2)).toEqual({ min: 1, max: 2 });
  });
});

describe('fingers', () => {
  it('gives the middle between the two and how far apart they are', () => {
    expect(fingers({ x: 10, y: 20 }, { x: 40, y: 60 })).toEqual({ middle: { x: 25, y: 40 }, apart: 50 });
  });
});
