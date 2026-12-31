import { type Config, DEFAULT_CONFIG, withBoardgenKnobs, withGameValues } from '@digdug/config';

const { engineering, game } = DEFAULT_CONFIG;
const { board_page, boardgen } = engineering;

/** The setting for rocks that do not lie in layers, each equally likely at every depth (Q64). */
export const NO_LAYERS = 0;

/** What the board page is showing. None of it decides anything about the game. */
export interface Settings {
  readonly seed: string;
  /** How many the board is for, which sets how deep it is (GDD §2). */
  readonly players: number;
  /** Steps nuggets keep apart, one of the generator's knobs. */
  readonly nuggets: number;
  /** How far rocks stray from their layer, another, or `NO_LAYERS`. */
  readonly layers: number;
}

/** What the page shows when its address says nothing. */
export const START: Settings = {
  seed: 'digdug',
  players: game.players.min,
  nuggets: boardgen.nugget_spacing,
  layers: game.rocks_by_depth ? boardgen.layer_spread : NO_LAYERS,
};

/** The values the page offers for each setting that is a number. */
export const OFFERED = {
  players: Object.keys(game.board_height).map(Number),
  nuggets: board_page.nugget_spacing_candidates,
  layers: [NO_LAYERS, ...board_page.layer_spread_candidates],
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

/** What the address names the board page by. Without it the address opens the game. */
export const BOARD_PAGE = 'board';

/** Whether an address asks for the board page. */
export function asksForBoardPage(search: string): boolean {
  return new URLSearchParams(search).get('page') === BOARD_PAGE;
}

/**
 * The address that shows these settings. It names every one, so a link keeps
 * showing the same board when what the page starts with changes.
 */
export function addressOf(settings: Settings): string {
  const named = Object.entries(settings).map(([name, value]) => [name, String(value)]);
  return `?${new URLSearchParams([['page', BOARD_PAGE], ...named])}`;
}

/** The config with these settings. */
export function configOf({ nuggets, layers }: Pick<Settings, 'nuggets' | 'layers'>): Config {
  const spaced = withBoardgenKnobs(DEFAULT_CONFIG, { nugget_spacing: nuggets });
  return layers === NO_LAYERS
    ? withGameValues(spaced, { rocks_by_depth: false })
    : withGameValues(withBoardgenKnobs(spaced, { layer_spread: layers }), { rocks_by_depth: true });
}
