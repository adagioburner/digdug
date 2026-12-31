import { type Config, DEFAULT_CONFIG, withBoardgenKnobs } from '@digdug/config';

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
  players: Object.keys(game.board_height).map(Number),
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

/** What the address names the board page by. Without it the address opens the game. */
export const BOARD_PAGE = 'board';

/** Whether an address asks for the board page. */
export function asksForBoardPage(search: string): boolean {
  return new URLSearchParams(search).get('page') === BOARD_PAGE;
}

/** A page of the online part of the site: the game list, one game, or New game on this device for someone who came from there. */
export type OnlineRoute = { readonly at: 'games' } | { readonly at: 'game'; readonly id: string } | { readonly at: 'device' };

const ONLINE_PAGE = 'online';

/** What an address asks for of the online part, or null if it asks for something else (Q64). */
export function onlineRouteFrom(search: string): OnlineRoute | null {
  const asked = new URLSearchParams(search);
  if (asked.get('page') !== ONLINE_PAGE) return null;
  const id = asked.get('game') ?? '';
  // What cannot be a game's id leads to the list.
  if (/^[a-z0-9]+$/.test(id)) return { at: 'game', id };
  return { at: asked.has('device') ? 'device' : 'games' };
}

export function addressOfRoute(route: OnlineRoute): string {
  const more = route.at === 'game' ? [['game', route.id]] : route.at === 'device' ? [['device', '1']] : [];
  return `?${new URLSearchParams([['page', ONLINE_PAGE], ...more])}`;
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
  return withBoardgenKnobs(DEFAULT_CONFIG, { nugget_spacing: nuggets, layer_spread: layers });
}
