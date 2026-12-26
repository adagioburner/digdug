import { type Config, DEFAULT_CONFIG, withBoardgenKnobs, withHeightsToTry } from '@digdug/config';

const { engineering, game } = DEFAULT_CONFIG;
const { board_page, boardgen } = engineering;

/** What the board page is showing. None of it decides anything about the game. */
export interface Settings {
  readonly seed: string;
  /** How many the board is for, which sets how deep it is (GDD §2). */
  readonly players: number;
  /** Steps nuggets keep apart, one of the generator's knobs. */
  readonly nuggets: number;
  /** How far rocks stray from their layer, another. */
  readonly layers: number;
}

/** What the page shows when its address says nothing. */
export const START: Settings = {
  seed: 'digdug',
  players: game.players.min,
  nuggets: boardgen.nugget_spacing,
  layers: boardgen.layer_spread,
};

/** The values the page offers for each setting that is a number. */
export const OFFERED = {
  players: Object.keys(board_page.heights_to_try).map(Number),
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
  return {
    seed: asked.get('seed') ?? START.seed,
    players: number('players'),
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

/** The config with these settings, and with the depths to try in place of what is not decided (Q47). */
export function configOf({ nuggets, layers }: Pick<Settings, 'nuggets' | 'layers'>): Config {
  return withBoardgenKnobs(withHeightsToTry(DEFAULT_CONFIG), { nugget_spacing: nuggets, layer_spread: layers });
}

const SOUNDS = ['ba', 'da', 'di', 'do', 'ga', 'go', 'ka', 'ki', 'ko', 'la', 'lo', 'lu', 'ma', 'mi', 'mo', 'na', 'ni', 'pa'];

/** A new seed that can be read out: three syllables, such as `kodami`. */
export function anotherSeed(random: () => number = Math.random): string {
  return Array.from({ length: 3 }, () => SOUNDS[Math.floor(random() * SOUNDS.length)]).join('');
}
