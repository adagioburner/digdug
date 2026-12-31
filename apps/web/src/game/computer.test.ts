import { DEFAULT_CONFIG } from '@digdug/config';
import { describe, expect, it } from 'vitest';

import { playComputers } from './computer.ts';
import type { HotseatGame } from './hotseat.ts';
import { keepAsItGoes, resume } from './kept.ts';
import { clockByHand, gameFrom, gameOnBoard, memoryStore, withComputers } from './testing.ts';

const { slice_ms } = DEFAULT_CONFIG.engineering.computer_page;
const { computer_step_seconds } = DEFAULT_CONFIG.play;

/** Two nuggets, each under one sand and one clay. */
const BOARD = `
sa    ba    sa
   ba    ba
cl    ba    cl
   ba    ba
Au    ba    Au
   ba    ba
`;

/** Ann, and Ben for whom the computer plays. */
const annAndTheComputer = (seconds: number): HotseatGame => withComputers(gameOnBoard(BOARD, [['ice', 'ice'], ['sand', 'clay']]), [null, seconds]);

const played = (game: HotseatGame): string[] => game.view().steps.map(({ action }) => action.type);

describe('playComputers', () => {
  it('leaves the people alone, and thinks once a computer is on turn, for as long as its seat says', () => {
    const [game, clock] = [annAndTheComputer(2), clockByHand()];
    playComputers(game, clock);
    expect(clock.goOn()).toBe(false);
    game.act({ type: 'endTurn' });
    const started = clock.now();
    while (game.view().steps.length === 1) expect(clock.goOn()).toBe(true);
    const seconds = (clock.now() - started) / 1000;
    expect(seconds).toBeGreaterThanOrEqual(2);
    expect(seconds).toBeLessThan(2.1);
  });

  it('hands the page back between slices of thought', () => {
    const [game, clock] = [annAndTheComputer(1), clockByHand()];
    playComputers(game, clock);
    game.act({ type: 'endTurn' });
    let slices = 0;
    for (; game.view().steps.length === 1; slices++) {
      const before = clock.now();
      clock.goOn();
      // A look at this clock takes 5 ms, and so does drawing the page.
      expect(clock.now() - before).toBeLessThan(slice_ms + 25);
    }
    expect(slices).toBeGreaterThan(20);
  });

  it('plays its turn out a step at a time, as far apart as Q63 has it, and then waits for the person again', () => {
    const [game, clock] = [annAndTheComputer(1), clockByHand()];
    const at: number[] = [];
    playComputers(game, clock);
    game.act({ type: 'endTurn' });
    game.subscribe(() => at.push(clock.now()));
    while (clock.goOn());
    expect(played(game)).toEqual(['endTurn', 'dig', 'dig', 'endTurn']);
    expect(game.view().state.players[1]?.money).toBe(55);
    for (const [i, moment] of at.slice(1).entries()) {
      expect(moment - (at[i] ?? 0)).toBeGreaterThanOrEqual(computer_step_seconds * 1000);
      expect(moment - (at[i] ?? 0)).toBeLessThan(computer_step_seconds * 1000 + 50);
    }
    expect(game.localSeats).toContain(game.view().state.onTurn);
  });

  it('plays a whole game between computers to its end, and then nothing more', () => {
    const [game, clock] = [withComputers(gameFrom('computers', 4), [0.1, 0.1, 0.1, 0.1]), clockByHand()];
    playComputers(game, clock);
    while (clock.goOn()) expect(game.view().state.turn.number).toBeLessThan(200);
    expect(game.view().state.result).not.toBeNull();
  });

  it('stops where it is when the game is left, while it thinks and while its turn plays out', () => {
    for (const steps of [1, 2]) {
      const [game, clock] = [annAndTheComputer(1), clockByHand()];
      const stop = playComputers(game, clock);
      game.act({ type: 'endTurn' });
      clock.goOn();
      while (game.view().steps.length < steps) clock.goOn();
      stop();
      while (clock.goOn());
      expect(game.view().steps).toHaveLength(steps);
    }
  });

  it('starts a turn over that a reload cut in two', () => {
    const [game, clock, store] = [annAndTheComputer(1), clockByHand(), memoryStore()];
    keepAsItGoes(store, game);
    const stop = playComputers(game, clock);
    game.act({ type: 'endTurn' });
    while (played(game).length < 2) clock.goOn();
    stop();

    const back = resume(store) as HotseatGame;
    expect(played(back)).toEqual(['endTurn', 'dig']);
    const later = clockByHand();
    playComputers(back, later);
    expect(played(back)).toEqual(['endTurn']);
    while (later.goOn());
    expect(played(back)).toEqual(['endTurn', 'dig', 'dig', 'endTurn']);
  });
});
