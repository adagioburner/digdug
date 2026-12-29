import type { ReactNode } from 'react';

/**
 * The pictures a player chooses from (GDD §11.2, Q30): one excavator in eight
 * colours. First drafts by Claude, for Andrei to judge on the site (Q43).
 *
 * The colours stay apart for the common kinds of colour blindness, and each has
 * a marking of its own as well, so that no two pictures differ by colour alone.
 */
export const PICTURES = ['orange', 'blue', 'green', 'yellow', 'red', 'sky', 'pink', 'grey'] as const;

export type PictureId = (typeof PICTURES)[number];

interface Livery {
  readonly colour: string;
  /** What the marking is called, for those who hear the page. */
  readonly marking: string;
  /** Drawn around 0,0, about 10 wide and 9 tall. */
  readonly mark: ReactNode;
}

export const LIVERIES: Readonly<Record<PictureId, Livery>> = {
  orange: { colour: '#f08c1a', marking: 'a star', mark: <path d="M0 -5L1.5 -1.7L5 -1.4L2.3 0.9L3.2 4.4L0 2.5L-3.2 4.4L-2.3 0.9L-5 -1.4L-1.5 -1.7Z" /> },
  blue: { colour: '#2f6fc4', marking: 'a ring', mark: <path d="M0 -4.6a4.6 4.6 0 1 0 0.01 0ZM0 -2.1a2.1 2.1 0 1 1 -0.01 0Z" fillRule="evenodd" /> },
  green: { colour: '#1d9a6c', marking: 'a diamond', mark: <path d="M0 -4.8L5 0L0 4.8L-5 0Z" /> },
  yellow: { colour: '#f2d324', marking: 'slanting stripes', mark: <path d="M-5.6 4.4L-2.6 -4.4H-0.4L-3.4 4.4ZM-1.2 4.4L1.8 -4.4H4L1 4.4Z" /> },
  red: { colour: '#c93a2b', marking: 'a lightning bolt', mark: <path d="M1.8 -5.2L-4 0.9H-0.6L-1.8 5.2L4 -1.2H0.6Z" /> },
  sky: { colour: '#5cbcec', marking: 'a wave', mark: <path d="M-5.5 1.6Q-2.8 -5.4 0 -0.6T5.5 -1.8V1.4Q2.8 7 0 2.4T-5.5 4.4Z" /> },
  pink: { colour: '#dd7fb6', marking: 'three dots', mark: <path d="M0 -4.8a2.1 2.1 0 1 0 0.01 0ZM-3.1 0.4a2.1 2.1 0 1 0 0.01 0ZM3.1 0.4a2.1 2.1 0 1 0 0.01 0Z" /> },
  grey: { colour: '#8d939c', marking: 'an arrowhead', mark: <path d="M-4.8 4.2L0 -4.8L4.8 4.2L0 1.4Z" /> },
};

/** Where an excavator's colour is dark, its marking is light. */
const LIGHT_MARK: ReadonlySet<PictureId> = new Set(['blue', 'green', 'red']);

export function nameOfPicture(picture: PictureId): string {
  return `${picture} excavator with ${LIVERIES[picture].marking}`;
}

/** An excavator seen from the side, facing right, as wide as it is told. */
export function Excavator({ picture, width }: { readonly picture: PictureId; readonly width: number }) {
  const { colour, mark } = LIVERIES[picture];
  return (
    <svg className="excavator" viewBox="0 0 64 48" width={width} height={(width * 48) / 64} aria-hidden="true">
      <g stroke="#1d1a17" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
        {/* The arm reaches out over the front and down to the ground. */}
        <path d="M29 27L42 7.5L46.5 9.5L36 30Z" fill={colour} />
        <path d="M41.5 8.5L45 5.5L58.5 24L54.5 26.5Z" fill={colour} />
        <path d="M53 24.5L60.5 25.5Q62.5 33 57 38.5L52.5 37.5L50.6 39.4L49.8 36L47.4 36.4Q53 32 53 24.5Z" fill="#6d6a66" />
        {/* The tracks. */}
        <rect x="5" y="36" width="37" height="10" rx="5" fill="#3b3733" />
        <path d="M11 41h0.01M18.5 41h0.01M26 41h0.01M33.5 41h0.01" stroke="#a49e95" strokeWidth="4" />
        <path d="M16 36V33H31V36Z" fill="#6d6a66" />
        {/* The house, with its cab. */}
        <path d="M3.5 33.5V20.5Q3.5 18.5 5.5 18.5H20V11Q20 9 22 9H30.5Q32 9 32.6 10.4L37 21.5V33.5Z" fill={colour} />
        <path d="M23 12H30L33.4 21H23Z" fill="#dff1f7" />
      </g>
      <g transform="translate(12.4 26)" fill={LIGHT_MARK.has(picture) ? '#ffffff' : '#1d1a17'}>
        {mark}
      </g>
    </svg>
  );
}
