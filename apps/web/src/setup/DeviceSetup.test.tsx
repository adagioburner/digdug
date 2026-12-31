import { DEFAULT_CONFIG } from '@digdug/config';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';

import { limitsOf, type LocalSetup, newLocalSetup, withComputer, withThinking } from './local.ts';
import { DeviceSetup } from './DeviceSetup.tsx';

const LIMITS = limitsOf(DEFAULT_CONFIG);

const screen = (setup: LocalSetup): string =>
  renderToStaticMarkup(<DeviceSetup setup={setup} onChange={() => {}} onStart={() => {}} />).replaceAll('<!-- -->', '');

/** Each seat as it is drawn. */
const seats = (setup: LocalSetup): string[] => screen(setup).split('<li class="seat">').slice(1).map((seat) => seat.split('</li>')[0] ?? '');

/** The bar at the bottom: what it says, and whether Start can be tapped. */
function bar(setup: LocalSetup): readonly [string | undefined, boolean] {
  const [, words, attributes] = /<div class="start"><p[^>]*>([^<]*)<\/p><button([^>]*)>/.exec(screen(setup)) ?? [];
  return [words, !attributes?.includes('disabled')];
}

describe('the seats of New game', () => {
  const people = newLocalSetup(LIMITS, 'digdug');
  const second = withComputer(people, 2, true);

  it('are each Human or Computer, and Human to begin with (GDD §11.7)', () => {
    const chosen = (setup: LocalSetup) => seats(setup).map((seat) => /checked=""[^>]*\/><span>([^<]*)</.exec(seat)?.[1]);
    expect(chosen(people)).toEqual(['Human', 'Human']);
    expect(chosen(second)).toEqual(['Human', 'Computer']);
  });

  it('have a thinking time for a computer, where a person has tools to choose', () => {
    const [ann, computer] = seats(second);
    expect(ann).toContain('Player 1’s first tool: not chosen');
    expect(ann).not.toContain('Thinking time');
    expect(computer).toMatch(/Thinking time<input type="number"[^>]*min="1" max="60"[^>]*value="10"/);
    expect(computer).toContain('1 to 60');
    expect(computer).toContain('Chooses its own tools when the game starts.');
    expect(computer).not.toContain('class="tool"');
  });

  it('wait for people to choose, and for computers with no time they can keep to', () => {
    expect(bar(people)).toEqual(['Still to choose tools: Player 1 and Player 2.', false]);
    expect(bar(second)).toEqual(['Still to choose tools: Player 1.', false]);
    const both = withComputer(second, 1, true);
    expect(bar(both)).toEqual(['Everyone is ready.', true]);
    expect(bar(withThinking(both, 1, '99'))).toEqual(['Thinking time from 1 to 60 seconds: Player 1.', false]);
  });
});
