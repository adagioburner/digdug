import {
  type Config,
  DEFAULT_CONFIG,
  isNotDecided,
  LOWER_COLUMNS,
  type LowerColumns,
  withBoardgenKnobs,
  withGameValues,
} from '@digdug/config';

const { board_page, boardgen } = DEFAULT_CONFIG.engineering;

/** What the board page is showing. None of it decides anything about the game. */
export interface Settings {
  readonly seed: string;
  readonly width: number;
  readonly depth: number;
  /** Which columns sit lower; it matters only for an odd width (Q41). */
  readonly lower: LowerColumns;
  /** How tall a hex is drawn, as a share of a regular one's height. */
  readonly shape: number;
  /** Steps nuggets keep apart, one of the generator's knobs. */
  readonly nuggets: number;
  /** How far rocks stray from their layer, another. */
  readonly layers: number;
}

const { board_width } = DEFAULT_CONFIG.game;

/** What the page shows when its address says nothing. */
export const START: Settings = {
  seed: 'digdug',
  width: isNotDecided(board_width) ? (board_width.first_to_try as number) : board_width,
  depth: board_page.height_start,
  lower: 'even',
  shape: 1,
  nuggets: boardgen.nugget_spacing,
  layers: boardgen.layer_spread,
};

/** The values the page offers for each setting that is a number. */
export const OFFERED = {
  width: board_page.width_candidates,
  depth: board_page.height_candidates,
  shape: board_page.hex_height_shares,
  nuggets: board_page.nugget_spacing_candidates,
  layers: board_page.layer_spread_candidates,
} as const;

/** The settings an address asks for. What it leaves out, or asks for and is not offered, starts as `START`. */
export function settingsFrom(search: string): Settings {
  const asked = new URLSearchParams(search);
  const number = (name: keyof typeof OFFERED): number => {
    const value = Number(asked.get(name) ?? Number.NaN);
    return OFFERED[name].includes(value) ? value : START[name];
  };
  const lower = asked.get('lower') as LowerColumns;
  return {
    seed: asked.get('seed') ?? START.seed,
    width: number('width'),
    depth: number('depth'),
    lower: LOWER_COLUMNS.includes(lower) ? lower : START.lower,
    shape: number('shape'),
    nuggets: number('nuggets'),
    layers: number('layers'),
  };
}

/**
 * The address that shows these settings. It names every one, so a link keeps
 * showing the same board when what the page starts with changes.
 */
export function addressOf(settings: Settings): string {
  return `?${new URLSearchParams(Object.entries(settings).map(([name, value]) => [name, String(value)]))}`;
}

/** The config with these settings tried in place of what is not decided. */
export function configOf({ width, depth, lower, nuggets, layers }: Settings): Config {
  const sized = withGameValues(DEFAULT_CONFIG, {
    board_width: width,
    board_height: depth,
    // With an even width the choice only mirrors the board, and is not offered.
    lower_columns: width % 2 === 0 ? START.lower : lower,
  });
  return withBoardgenKnobs(sized, { nugget_spacing: nuggets, layer_spread: layers });
}

const SOUNDS = ['ba', 'da', 'di', 'do', 'ga', 'go', 'ka', 'ki', 'ko', 'la', 'lo', 'lu', 'ma', 'mi', 'mo', 'na', 'ni', 'pa'];

/** A new seed that can be read out: three syllables, such as `kodami`. */
export function anotherSeed(random: () => number = Math.random): string {
  return Array.from({ length: 3 }, () => SOUNDS[Math.floor(random() * SOUNDS.length)]).join('');
}
