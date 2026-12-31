import { describe, expect, it } from 'vitest';

import { at, digAt, gameOn, play } from '../../core/src/testing.ts';
import { actionsOfBranch, nameOf, weigh } from './weigh.ts';

const numbers = { nuggetsWeighed: 10, runDigsMax: 4 };
/** Prices at which nothing on the market is worth buying for one nugget. */
const DEAR = [['basalt', 9], ['granite', 9], ['slate', 9], ['limestone', 9], ['ice', 9]] as const;

// Three nuggets, each under one hex of its own rock, too far apart for one run.
const board = `
sa    gr    gr    ic    gr    gr    cl
   gr    gr    gr    gr    gr    gr
Au    gr    gr    Au    gr    gr    Au
   gr    gr    gr    gr    gr    gr
`;

describe('what the computer weighs (Q33, part a)', () => {
  it('is every nugget in reach, the cheapest first, and the end of the turn', () => {
    // Its own clay, someone's sand at a coin, and ice only on the market.
    const state = gameOn(board, { tools: [['clay', 'basalt'], ['sand', 'basalt']], market: DEAR });
    const branches = weigh(state, numbers);
    expect(branches.map((branch) => (branch.kind === 'collect' ? [branch.way.nugget, branch.way.cost] : branch.kind))).toEqual([
      [at(state, 13, 2), 0],
      [at(state, 1, 2), 1],
      [at(state, 7, 2), 9],
      'end',
    ]);
  });

  it('is no more nuggets than its number', () => {
    const state = gameOn(board, { tools: [['clay', 'basalt'], ['sand', 'basalt']], market: DEAR });
    expect(weigh(state, { ...numbers, nuggetsWeighed: 2 }).map(({ kind }) => kind)).toEqual(['collect', 'collect', 'end']);
  });

  it('is a step towards a nugget too, but only where no nugget pays for itself', () => {
    const far = `
sa    ba    ic
   ba    ba
ba    ba    Au
   ba    ba
`;
    const kinds = (price: number): string[] => {
      const market = [...DEAR.slice(0, -1), ['ice', price]] as const;
      return weigh(gameOn(far, { tools: [['sand', 'clay'], ['clay', 'clay']], market }), numbers).map(({ kind }) => kind);
    };
    expect(kinds(4)).toEqual(['collect', 'end']);
    // One that costs just what it brings does not pay.
    expect(kinds(5)).toEqual(['collect', 'step', 'end']);
    expect(kinds(9)).toEqual(['collect', 'step', 'end']);
    // Without a dig of its own there is no step.
    const state = gameOn(far, { tools: [['clay', 'clay'], ['sand', 'clay']], market: DEAR });
    expect(weigh(state, numbers).map(({ kind }) => kind)).toEqual(['collect', 'end']);
  });

  it('is asked again from where the turn stands', () => {
    const state = gameOn(board, { tools: [['clay', 'basalt'], ['sand', 'basalt']], market: DEAR });
    const { state: after } = play(state, digAt(state, 13, 1));
    // The other two are out of this turn's reach now: a turn digs in one place.
    expect(weigh(after, numbers)).toEqual([{ kind: 'end' }]);
  });

  it('has one name for a nugget, whatever the way to it', () => {
    const own = gameOn(board, { tools: [['clay', 'basalt'], ['sand', 'basalt']], market: DEAR });
    const lent = gameOn(board, { tools: [['basalt', 'basalt'], ['clay', 'basalt']], market: DEAR });
    const names = [own, lent].map((state) => weigh(state, numbers).map(nameOf));
    expect(names[0]?.[0]).toBe(at(own, 13, 2));
    expect(names[1]?.[0]).toBe(at(own, 13, 2));
    expect(new Set(names[0]).size).toBe(names[0]?.length);
  });

  it('is done by the actions of a run, one dig, or the end of the turn', () => {
    const state = gameOn(board, { tools: [['clay', 'basalt'], ['sand', 'basalt']], market: DEAR });
    const [nearest] = weigh(state, numbers);
    if (nearest === undefined) throw new Error('nothing to weigh');
    expect(actionsOfBranch(state, nearest)).toEqual([digAt(state, 13, 1)]);
    expect(actionsOfBranch(state, { kind: 'step', hex: 3 })).toEqual([{ type: 'dig', hex: 3 }]);
    expect(actionsOfBranch(state, { kind: 'end' })).toEqual([{ type: 'endTurn' }]);
  });
});
