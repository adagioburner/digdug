import type { ServerMessage, SetupState } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { type GamePageState, NOTHING_YET, received, REQUEST, sent, withAhead } from './gameState.ts';
import { ANN, BEN, CAT, CHOSEN, FREE, seatFor, setupOf } from './testing.ts';

const state = (setup: SetupState): ServerMessage => ({ type: 'setup.state', setup });
const at = (setup: SetupState, user = BEN): GamePageState => received(NOTHING_YET, state(setup), user.id);

const EMPTY = setupOf([seatFor(ANN, 0), FREE]);
const WITH_BEN = setupOf([seatFor(ANN, 0), seatFor(BEN, 1)]);
const seat = 'person:b';

describe('what a page has sent and not seen come back', () => {
  it('shows at once, and adds up over quick taps whatever comes between', () => {
    let page = sent(at(WITH_BEN), seat, { tools: ['clay', null] });
    page = sent(page, seat, { tools: ['clay', 'sand'] });
    page = sent(page, seat, { name: 'Benno' });
    const first = setupOf([seatFor(ANN, 0), seatFor(BEN, 1, ['clay', null])]);
    page = received(page, state(first), BEN.id);
    expect(withAhead(first, page.ahead, BEN.id).seats[1]).toMatchObject({ name: 'Benno', tools: ['clay', 'sand'] });
    const whole = setupOf([seatFor(ANN, 0), { ...seatFor(BEN, 1, ['clay', 'sand']), name: 'Benno' }]);
    expect(received(page, state(whole), BEN.id).ahead).toEqual({});
  });

  it('is dropped with the seat, with the board tools were for, and when the server refuses', () => {
    const page = sent(at(WITH_BEN), seat, { tools: CHOSEN });
    expect(received(page, state(EMPTY), BEN.id).ahead).toEqual({});
    expect(received(page, state({ ...WITH_BEN, seed: 'other' }), BEN.id).ahead).toEqual({});
    const refused = received(page, { type: 'error', code: 'invalid', message: 'No.' }, BEN.id);
    expect(refused).toMatchObject({ ahead: {}, notice: 'No.' });
  });

  it('works for a request as for a seat', () => {
    const asked = setupOf(EMPTY.seats, { requests: [{ user: BEN.id, name: 'Ben', picture: 'blue' }] });
    const page = sent(at(asked), REQUEST, { picture: 'red' });
    expect(withAhead(asked, page.ahead, BEN.id).requests).toEqual([{ user: BEN.id, name: 'Ben', picture: 'red' }]);
    expect(withAhead(asked, page.ahead, CAT.id).requests).toEqual(asked.requests);
  });
});

describe('what people are told (GDD §11.2)', () => {
  const news = (before: SetupState, after: SetupState, user = BEN): string | null => received(at(before, user), state(after), user.id).notice;
  const chosen = setupOf([seatFor(ANN, 0, CHOSEN), seatFor(BEN, 1, CHOSEN)]);

  it('someone who asked: the answer', () => {
    expect(news(EMPTY, WITH_BEN)).toBe('Ann accepted you. Choose your tools.');
    expect(received(at(EMPTY), { type: 'setup.declined' }, BEN.id).notice).toContain('declined');
    expect(received(at(EMPTY), { type: 'setup.removed' }, BEN.id).notice).toContain('took you out');
  });

  it('the game master: who asks, and who has gone', () => {
    const asked = { ...EMPTY, requests: [{ user: CAT.id, name: 'Cat', picture: 'red' as const }] };
    expect(news(EMPTY, asked, ANN)).toBe('Cat asks to join.');
    expect(news(WITH_BEN, EMPTY, ANN)).toBe('Ben is out of the game.');
  });

  it('everyone whose tools went with the board (Q66), and nobody whose did not', () => {
    const cleared = setupOf(WITH_BEN.seats, { seed: 'other' });
    expect(news(chosen, cleared)).toBe('The board has changed. Choose your tools again.');
    expect(news(chosen, cleared, ANN)).toBeNull();
    expect(news(WITH_BEN, cleared)).toBeNull();
    expect(news(chosen, { ...chosen, name: 'Another' })).toBeNull();
  });

  it('that there is no such game', () => {
    expect(received(NOTHING_YET, { type: 'error', code: 'game_not_found', message: 'There is no such game.' }, 'b').gone).toBe('There is no such game.');
  });
});
