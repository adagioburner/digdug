import { ROCK_TYPES, type RockType } from '@digdug/config';
import { type Cell, NUGGET } from '@digdug/core';
import type { ReactNode } from 'react';

/**
 * The seven rocks and the nugget (GDD §2, Q29: "easy to tell apart, by color
 * and pattern"). First drafts, for Andrei to judge on the board page.
 *
 * Every rock has a pattern of its own as well as a colour. Sand, ice and
 * limestone are about equally light, so without colour it is the pattern that
 * tells them apart. The patterns are laid over the whole board and not hex by
 * hex, so a cluster reads as one body of rock. None of them has level rows of
 * pieces with shifted joints: that reads as brick, which Andrei ruled out (Q29).
 */
interface Texture {
  readonly colour: string;
  /** The repeating tile: its width and height, and what is drawn on it. */
  readonly tile: readonly [number, number];
  readonly turned?: number;
  readonly marks: ReactNode;
}

export const TEXTURES: Readonly<Record<RockType, Texture>> = {
  // Fine dots.
  sand: {
    colour: '#ecd28c',
    tile: [12, 12],
    marks: (
      <g fill="#a9803a">
        <circle cx="2" cy="3" r="0.9" />
        <circle cx="8.2" cy="1.6" r="0.7" />
        <circle cx="5.4" cy="6.8" r="1" />
        <circle cx="10.6" cy="8" r="0.8" />
        <circle cx="1.8" cy="10.4" r="0.7" />
        <circle cx="7.6" cy="11" r="0.9" />
      </g>
    ),
  },
  // Long soft waves.
  clay: {
    colour: '#c4683d',
    tile: [20, 13],
    marks: (
      <g fill="none">
        <path d="M-5 5.5Q0 0.5 5 3.5T15 3.5T25 3.5" stroke="#873f20" strokeWidth="1.5" />
        <path d="M-5 12Q0 7 5 10T15 10T25 10" stroke="#e29a72" strokeWidth="1.3" />
      </g>
    ),
  },
  // Slanting streaks of light.
  ice: {
    colour: '#c5e8f6',
    tile: [18, 18],
    marks: (
      <g fill="none">
        <path d="M0 18L18 0M-3 3L3 -3M15 21L21 15" stroke="#ffffff" strokeWidth="3.2" />
        <path d="M3.5 7.5L9 2M9.5 16L14.5 11" stroke="#6fb4d2" strokeWidth="0.9" />
      </g>
    ),
  },
  // Fossil shells, lying every way.
  limestone: {
    colour: '#d3cdbd',
    tile: [25, 25],
    marks: (
      <g stroke="#857d64" strokeWidth="1.1" strokeLinecap="round" fill="none">
        <path d="M3 7a4 4 0 0 1 8 0M5.2 7a1.8 1.8 0 0 1 3.6 0" />
        <path d="M18 9a4 4 0 0 1 4.5 6.6M18.6 11.5a1.7 1.7 0 0 1 1.8 2.9" />
        <path d="M13.5 18a4 4 0 0 1 -6.6 4.4M11.4 18.4a1.8 1.8 0 0 1 -2.9 2" />
      </g>
    ),
  },
  // Thin slanting layers, close together.
  slate: {
    colour: '#51617a',
    tile: [5, 5],
    turned: 28,
    marks: <path d="M0 2.5H5" stroke="#8fa1bb" strokeWidth="0.9" />,
  },
  // Dark and light speckles.
  granite: {
    colour: '#b79794',
    tile: [16, 16],
    marks: (
      <>
        <path d="M2 3l2.2-1 1 1.8-1.8 1.4zM11 1.5l1.8.4-.4 1.8-1.8-.2zM7 9.5l2.4-.6.6 2-2.2.8zM13 11.5l1.6 1-1 1.6-1.6-1z" fill="#4a393b" />
        <path d="M6.6 4.6l1.8-.6.8 1.4-1.6 1zM1 9.6l1.8.4-.2 1.8-1.8-.2zM12.6 6.4l1.8-.4.4 1.8-1.8.4zM4.6 13.4l2 .2-.4 1.6-1.8-.2z" fill="#f2e8e6" />
      </>
    ),
  },
  // Three-armed cracks.
  basalt: {
    colour: '#2c2b32',
    tile: [24, 24],
    marks: (
      <path
        d="M6 6L5.4 1.4M6 6L10.4 8.6M6 6L2 9M18 8L20.6 4M18 8L21.6 11M18 8L13.6 7M9 18L4.6 16.6M9 18L11.4 13.8M9 18L10.6 22.4M19.6 19L15.6 21.6M19.6 19L18.4 14.8M19.6 19L23 21.6"
        stroke="#84818f"
        strokeWidth="1.1"
        strokeLinecap="round"
        fill="none"
      />
    ),
  },
};

/** What the rock around a nugget is drawn as: earth, dark enough that the gold stands out. */
const EARTH = '#5a4029';

/** An empty hex: the dark of a tunnel, darker than any rock. */
export const EMPTY_FILL = '#120d09';

/** How a hex is filled: with its rock's texture, or with earth under a nugget. */
export function fillOf(cell: Cell): string {
  return cell === NUGGET ? EARTH : `url(#rock-${cell})`;
}

/** The lump of gold, drawn on top of a nugget's hex and centred on it. */
export function Nugget({ x, y }: { readonly x: number; readonly y: number }) {
  return <use href="#nugget" x={x} y={y} />;
}

/**
 * The textures for the whole page to draw from. It has to be on the page once,
 * and takes no room; `display: none` would take the patterns away with it.
 */
export function TextureDefinitions() {
  return (
    <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
      <defs>
        {ROCK_TYPES.map((rock) => {
          const { colour, tile, turned = 0, marks } = TEXTURES[rock];
          const [width, height] = tile;
          return (
            <pattern
              key={rock}
              id={`rock-${rock}`}
              width={width}
              height={height}
              patternUnits="userSpaceOnUse"
              patternTransform={`rotate(${turned})`}
            >
              <rect width={width} height={height} fill={colour} />
              {marks}
            </pattern>
          );
        })}
        <g id="nugget">
          <path d="M-9 -2L-4 -8.5L4 -9L9.5 -3L8 5L1.5 9L-6 7.5Z" fill="#f4b81c" />
          <path d="M-9 -2L-4 -8.5L4 -9L0 -3L-4 -1Z" fill="#ffe58a" />
          <path d="M9.5 -3L8 5L1.5 9L3 2L0 -3Z" fill="#c98500" />
          <path d="M-5 -4.4L-3 -6.6" stroke="#ffffff" strokeWidth="1.4" strokeLinecap="round" />
        </g>
      </defs>
    </svg>
  );
}
