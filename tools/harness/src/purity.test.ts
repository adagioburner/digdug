import { describe, expect, it } from 'vitest';

import { findClockAndRandomUses } from './purity.ts';
import { listRepoFiles, readRepoFile } from './repo.ts';

describe('packages/', () => {
  it('never reads the clock or the system random numbers', () => {
    const files = listRepoFiles('packages/*/src/**/*.{ts,tsx}');
    expect(files).toContain('packages/core/src/rng.ts');
    const uses = files.flatMap((file) =>
      findClockAndRandomUses(readRepoFile(file)).map(({ line, name }) => `${file}:${line} uses ${name}`),
    );
    expect(uses).toEqual([]);
  });
});

describe('findClockAndRandomUses', () => {
  it.each([
    ['Math.random()', 'Math.random'],
    ['Math . random()', 'Math.random'],
    ["Math['random']()", 'Math.random'],
    ['const { random } = Math;', 'Math.random'],
    ['Date.now()', 'Date'],
    ['new Date()', 'Date'],
    ['performance.now()', 'performance'],
    ['crypto.getRandomValues(words)', 'crypto'],
    ['setTimeout(next, 10)', 'setTimeout'],
    ['setInterval(next, 10)', 'setInterval'],
    ["globalThis['Date'].now()", 'globalThis'],
    ['`seed ${Math.random()}`', 'Math.random'],
    ['`a ${`b ${{ c: Date.now() }}`}`', 'Date'],
  ])('finds %s', (code, name) => {
    expect(findClockAndRandomUses(`const before = 1;\n${code}\n`)).toEqual([{ line: 2, name }]);
  });

  it.each([
    'Math.floor(x) + Math.SQRT2',
    '// Math.random() is not allowed here',
    '/* nor\n is Date.now() */',
    "'Date.now()'",
    '"it\'s Date.now()"',
    '`Date.now() ${seed} Math.random()`',
    'const updateDate = isDated;',
    'game.performance',
  ])('leaves %s alone', (code) => {
    expect(findClockAndRandomUses(code)).toEqual([]);
  });
});
