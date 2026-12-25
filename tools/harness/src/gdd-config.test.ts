import { GDD_ROWS } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { readRepoFile } from './repo.ts';

/** The rows of each table in GDD §9, cell by cell, without the headings. */
function tablesOfSection9(gdd: string): string[][][] {
  const section = /^## 9\. .*?(?=^## )/ms.exec(gdd)?.[0];
  if (section === undefined) throw new Error('GDD.md has no section 9');
  return [...section.matchAll(/(?:^\|.*\n)+/gm)].map(([table]) =>
    table
      .trimEnd()
      .split('\n')
      .slice(2) // the headings and the line under them
      .map((row) => row.split('|').slice(1, -1).map((cell) => cell.trim())),
  );
}

describe('GDD §9', () => {
  it('is what the config holds, row for row', () => {
    const [game, play, ...more] = tablesOfSection9(readRepoFile('GDD.md'));
    const held = (part: 'game' | 'play'): string[][] =>
      GDD_ROWS.filter((row) => row.part === part).map(({ parameter, value, source }) => [parameter, value, source]);

    // A failure here means a number changed in the GDD: change the config to
    // match (packages/config), and then the row in packages/config/src/gdd.ts.
    expect(game).toEqual(held('game'));
    expect(play).toEqual(held('play'));
    expect(more).toEqual([]);
  });
});
