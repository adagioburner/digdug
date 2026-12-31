import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, GDD_RULES, ROCK_TYPES } from '@digdug/config';
import { hexCount } from '@digdug/core';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { hotseatGame, type HotseatStart } from '../game/hotseat.ts';
import { finished } from './choosing.ts';
import { limitsOf, type LocalSetup, newLocalSetup, nameInSetup, withCount, withTool } from './local.ts';
import { DeviceSetup } from './DeviceSetup.tsx';
import { startOf } from './start.ts';

/** The one statement of GDD §3 to §7 that is about a page. The others are tested in packages/core. */

const LIMITS = limitsOf(DEFAULT_CONFIG);
const PLAYERS = 3;

const screen = (setup: LocalSetup): string => renderToStaticMarkup(<DeviceSetup setup={setup} onChange={() => {}} onStart={() => {}} />);

/** Every seat's tools as the screen shows them, seat by seat. */
function toolsOn(drawn: string): string[] {
  return [...drawn.matchAll(/class="tool" aria-label="([^"]*)"/g)].map(([, label]) => label as string);
}

/** Three seats, each with two tools of its own. */
function chosen(): LocalSetup {
  let setup = withCount(newLocalSetup(LIMITS, 'digdug'), PLAYERS, LIMITS);
  for (const [i, { id }] of setup.seats.entries()) {
    for (const place of [0, 1]) setup = withTool(setup, id, place, ROCK_TYPES[2 * i + place] ?? 'sand');
  }
  return setup;
}

describe(GDD_RULES.startingToolsOnSetupScreen, () => {
  it('has the whole board on the same page as the tools', () => {
    const board = generateBoard('digdug', PLAYERS, DEFAULT_CONFIG);
    expect(screen(chosen()).match(/data-hex=/g)).toHaveLength(hexCount(board));
  });

  it("shows every player's choices at once, and which are still to be made", () => {
    const nobody = withCount(newLocalSetup(LIMITS, 'digdug'), PLAYERS, LIMITS);
    expect(toolsOn(screen(nobody))).toEqual([1, 2, 3].flatMap((n) => [`Player ${n}’s first tool: not chosen`, `Player ${n}’s second tool: not chosen`]));
    const setup = chosen();
    expect(toolsOn(screen(setup))).toEqual(
      setup.seats.flatMap(({ id, tools }) => ['first', 'second'].map((place, i) => `${nameInSetup(setup, id)}’s ${place} tool: ${tools[i]}`)),
    );
  });

  it('lets a tool be changed until the game starts, which it does with the last choice', () => {
    const before = chosen();
    const seat = before.seats[1]?.id ?? 0;
    const after = withTool(withTool(before, seat, 0, 'basalt'), seat, 0, 'granite');
    expect(toolsOn(screen(after))[2]).toBe('Player 2’s first tool: granite');
    const { state } = hotseatGame(finished(startOf(after, DEFAULT_CONFIG, () => 0)) as HotseatStart).view();
    expect(state.players.map(({ tools }) => tools.map(({ rock }) => rock))).toEqual(after.seats.map(({ tools }) => tools));
  });

  it('starts only when every tool is chosen', () => {
    const start = (setup: LocalSetup): string => /<button type="button" class="main"[^>]*>Start/.exec(screen(setup))?.[0] ?? '';
    expect(start(newLocalSetup(LIMITS, 'digdug'))).toContain('disabled');
    expect(start(chosen())).not.toBe('');
    expect(start(chosen())).not.toContain('disabled');
  });
});
