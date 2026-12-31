import type { Action, GameState, HexId } from '@digdug/core';

import { actionsOf, stepNearer, type Way, waysToNuggets } from './ways.ts';

/** Something the computer can do next in its turn. After any but the last it is asked again. */
export type Branch =
  | { readonly kind: 'collect'; readonly way: Way }
  /** One dig with a tool of its own, towards a nugget. */
  | { readonly kind: 'step'; readonly hex: HexId }
  | { readonly kind: 'end' };

export interface WeighNumbers {
  /** How many nuggets are weighed, the cheapest to collect. */
  readonly nuggetsWeighed: number;
  /** The most digs in a run to a nugget. */
  readonly runDigsMax: number;
}

/**
 * What the computer weighs at a point of its turn, the cheapest nugget first
 * and the end of the turn last (Q33, part a). A nugget is one branch, by its cheapest run;
 * buying is part of a run and never a branch of its own. A step towards a nugget is
 * weighed only where no nugget pays for itself.
 */
export function weigh(state: GameState, { nuggetsWeighed, runDigsMax }: WeighNumbers): Branch[] {
  const ways = waysToNuggets(state, runDigsMax).slice(0, nuggetsWeighed);
  const branches: Branch[] = ways.map((way) => ({ kind: 'collect', way }));
  if (!ways.some((way) => pays(state, way))) {
    const hex = stepNearer(state);
    if (hex !== null) branches.push({ kind: 'step', hex });
  }
  branches.push({ kind: 'end' });
  return branches;
}

/** Whether a nugget brings more than it costs to collect. */
export function pays({ rules }: GameState, { cost }: Way): boolean {
  return cost < rules.nugget_reward;
}

/** The same nugget is the same branch in every imagined game, though the run to it may be another one there. */
export function nameOf(branch: Branch): number {
  switch (branch.kind) {
    case 'collect':
      return branch.way.nugget;
    case 'step':
      return -1;
    case 'end':
      return -2;
  }
}

export function actionsOfBranch(state: GameState, branch: Branch): Action[] {
  switch (branch.kind) {
    case 'collect':
      return actionsOf(state, branch.way);
    case 'step':
      return [{ type: 'dig', hex: branch.hex }];
    case 'end':
      return [{ type: 'endTurn' }];
  }
}
