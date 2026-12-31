import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG, type RockType } from '@digdug/config';
import { boardFromText, createRng } from '@digdug/core';
import { describe, expect, it } from 'vitest';

import { RULES } from '../../core/src/testing.ts';
import { type BeforeTheGame, type ChoosingTools, startChoosingTools } from './tools.ts';
import { versionOf } from './versions.ts';

const exploration = DEFAULT_CONFIG.play.search_exploration_constant;
const version = versionOf(DEFAULT_CONFIG.play);

function chooseOver(before: BeforeTheGame, games: number, seed = 'computer'): ChoosingTools {
  let choosing: ChoosingTools | null = null;
  choosing = startChoosingTools(before, version, {
    thinkingMs: games,
    now: () => choosing?.imagined() ?? 0,
    rng: createRng(seed),
    exploration,
  });
  expect(choosing.step(Infinity)).toBe(true);
  expect(choosing.imagined()).toBe(games);
  return choosing;
}

describe('the starting tools a computer chooses (Q33, part d)', () => {
  it.each([2, 3, 4, 5, 6])('are as many as the rules give, for rocks of the game, with %i players', (players) => {
    const before: BeforeTheGame = {
      rules: RULES,
      board: generateBoard('tools', players, DEFAULT_CONFIG),
      seat: players - 1,
      chosen: Array.from({ length: players }, (_, seat): RockType[] | null => (seat % 2 === 0 && seat < players - 1 ? ['sand', 'ice'] : null)),
    };
    for (const games of [0, 60]) {
      const tools = chooseOver(before, games).tools();
      expect(tools).toHaveLength(RULES.starting_tools);
      for (const rock of tools) expect(RULES.rock_types).toContain(rock);
    }
    expect(chooseOver(before, 60, 'a').tools()).toEqual(chooseOver(before, 60, 'a').tools());
  });

  it('are the ones that open the way to the nuggets, where no others do', () => {
    // Everything lies under ice and slate, four times over, and nothing under the rest.
    const board = boardFromText(`
ic    gr    ic    gr    ic    gr    ic
   gr    gr    gr    gr    gr    gr
sl    gr    sl    gr    sl    gr    sl
   gr    gr    gr    gr    gr    gr
Au    gr    Au    gr    Au    gr    Au
   gr    gr    gr    gr    gr    gr
gr    gr    gr    gr    gr    gr    gr
   gr    gr    gr    gr    gr    gr
`);
    const before: BeforeTheGame = { rules: RULES, board, seat: 0, chosen: [null, ['basalt', 'basalt']] };
    expect([...chooseOver(before, 3000).tools()].sort()).toEqual(['ice', 'slate']);
  });
});
