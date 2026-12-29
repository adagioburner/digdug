import { GDD_RULES } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { listRepoFiles, readRepoFile } from './repo.ts';

/** The tests of the statements: the rules engine's, and those of the one that is about the setup screen. */
const RULES_TESTS = ['packages/core/src/rules.*.test.ts', 'apps/web/src/setup/rules.*.test.tsx'];

const rulesTests = (): string[] => RULES_TESTS.flatMap(listRepoFiles);

/** The tagged paragraphs of GDD §3 to §7, in order. */
function statements(gdd: string): string[] {
  const sections = /^## 3\. .*?(?=^## 8\. )/ms.exec(gdd)?.[0];
  if (sections === undefined) throw new Error('GDD.md has no sections 3 to 7');
  return sections.split('\n\n').map((paragraph) => paragraph.trim()).filter((paragraph) => paragraph.startsWith('['));
}

describe('GDD §3 to §7', () => {
  it('is what GDD_RULES holds, word for word', () => {
    // A failure here means a rule changed in the GDD: look at its tests and the
    // code, then change packages/config/src/gdd-rules.ts to match.
    expect(statements(readRepoFile('GDD.md'))).toEqual(Object.values(GDD_RULES));
  });

  it('has a test for every statement', () => {
    const files = rulesTests();
    expect(files).toHaveLength(6);
    const tested = files.flatMap((file) => [...readRepoFile(file).matchAll(/^describe\(GDD_RULES\.(\w+), /gm)].map(([, name]) => name));
    expect(new Set(tested).size).toBe(tested.length);
    expect([...tested].sort()).toEqual(Object.keys(GDD_RULES).sort());
  });

  it('has its tests in the order of the GDD, section by section', () => {
    const order = Object.keys(GDD_RULES);
    for (const file of rulesTests()) {
      const names = [...readRepoFile(file).matchAll(/^describe\(GDD_RULES\.(\w+), /gm)].map(([, name]) => order.indexOf(name as string));
      expect(names, file).toEqual([...names].sort((a, b) => a - b));
    }
  });
});
