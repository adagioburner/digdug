import { generateBoard } from '@digdug/boardgen';
import { DEFAULT_CONFIG } from '@digdug/config';
import type { NewGame } from '@digdug/protocol';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';

import { openSocket, post, register } from './person.ts';
import { type Site, startSite } from './site.ts';

let site: Site;

beforeAll(async () => {
  site = await startSite();
}, 60_000);

afterAll(async () => {
  await site?.stop();
});

const get = (path: string, headers: Record<string, string> = {}): Promise<Response> => fetch(new URL(path, site.url), { headers });

const game = (name: string, others: NewGame['others'] = [null]): NewGame => ({
  name,
  seed: 'kodami',
  days: 3,
  shuffleSeats: false,
  gameMaster: { name: 'Ann', picture: 'orange', tools: ['sand', 'clay'] },
  others,
});

describe('the site', () => {
  it('serves the pages', async () => {
    const page = await get('/');
    expect(page.status).toBe(200);
    expect(await page.text()).toContain('<!doctype html>');
  });

  it('keeps what its server stores', async () => {
    const first = (await (await get('/api/health')).json()) as { stored: number };
    const second = (await (await get('/api/health')).json()) as { stored: number };
    expect(second.stored).toBe(first.stored + 1);
  });

  it('says so where there is nothing', async () => {
    expect((await get('/api/nothing')).status).toBe(404);
  });
});

describe('logging in', () => {
  it('keeps someone logged in by a cookie until they log out', async () => {
    const { user, cookie } = await register(site, 'Logger');
    expect(user.username).toBe('Logger');
    expect(await (await get('/api/me', { Cookie: cookie })).json()).toEqual(user);
    expect((await post(site, '/api/logout', {}, { Cookie: cookie })).headers.get('Set-Cookie')).toContain('Max-Age=0');
    expect((await get('/api/me', { Cookie: cookie })).status).toBe(401);

    const again = await post(site, '/api/login', { username: 'logger', password: 'dig dig dig' });
    expect(await again.json()).toEqual(user);
  });

  it('is refused with a reason', async () => {
    const wrong = await post(site, '/api/login', { username: 'Nobody', password: 'dig dig dig' });
    expect([wrong.status, await wrong.json()]).toEqual([401, { reason: 'wrong_credentials', message: 'That username and password do not match.' }]);
    expect((await post(site, '/api/register', { username: 'x' })).status).toBe(400);
    expect((await post(site, '/api/register', { username: 'x', password: 'dig dig dig' })).status).toBe(400);
  });

  it('is what the game list and a game ask for, from a page of this site', async () => {
    const { cookie } = await register(site, 'Outsider');
    expect((await get('/api/lobby')).status).toBe(401);
    await expect(openSocket(site, '/api/lobby', {})).rejects.toThrow('no socket');
    await expect(openSocket(site, '/api/lobby', { Cookie: cookie, Origin: 'https://elsewhere.example' })).rejects.toThrow('no socket');
    expect((await post(site, '/api/logout', {}, { Cookie: cookie, Origin: 'https://elsewhere.example' })).status).toBe(403);
    // A name the browser claims for itself is not believed.
    await expect(openSocket(site, '/api/lobby', { 'X-Digdug-User': '%7B%7D' })).rejects.toThrow('no socket');
  });
});

describe('a game between two people', () => {
  it('is listed, joined, set up and started', async () => {
    const [ann, bea, cal] = await Promise.all(['Ann', 'Bea', 'Cal'].map((name) => register(site, name)));
    if (ann === undefined || bea === undefined || cal === undefined) throw new Error('nobody came');
    const [annsList, beasList] = await Promise.all([ann.open('/api/lobby'), bea.open('/api/lobby')]);
    await beasList.next('lobby.games');

    annsList.send({ type: 'lobby.create', game: game('Deep down', [null, null]) });
    const { id } = await annsList.next('lobby.created');
    const row = { id, name: 'Deep down', gameMaster: 'Ann', started: false, seatsTaken: 1, seatsForPeople: 3 };
    expect((await beasList.next('lobby.games')).games).toEqual([expect.objectContaining({ ...row, mine: false, asked: false })]);

    const [anns, beas, cals] = await Promise.all([ann, bea, cal].map((person) => person.open(`/api/games/${id}`)));
    if (anns === undefined || beas === undefined || cals === undefined) throw new Error('no sockets');

    // Two ask for the same excavator. The first accepted has it, and the other is declined in the end.
    beas.send({ type: 'setup.requestJoin', name: 'Bea', picture: 'blue' });
    await anns.setup(({ requests }) => requests.length === 1);
    cals.send({ type: 'setup.requestJoin', name: 'Cal', picture: 'blue' });
    await anns.setup(({ requests }) => requests.length === 2);
    anns.send({ type: 'setup.respondToJoin', user: bea.user.id, accept: true });
    await beas.setup(({ seats }) => seats[1]?.user === bea.user.id);
    anns.send({ type: 'setup.respondToJoin', user: cal.user.id, accept: true });
    expect(await anns.next('error')).toMatchObject({ code: 'picture_taken' });
    anns.send({ type: 'setup.respondToJoin', user: cal.user.id, accept: false });
    await cals.next('setup.declined');
    expect((await beasList.next('lobby.games', ({ games }) => games[0]?.mine === true)).games[0]).toMatchObject({ seatsTaken: 2 });

    // Start waits for Bea's tools.
    anns.send({ type: 'setup.start' });
    expect(await anns.next('error')).toMatchObject({ message: 'Still to choose tools: Bea.' });
    beas.send({ type: 'setup.setTools', seed: 'kodami', players: 3, tools: ['ice', 'granite'] });
    await anns.setup(({ seats }) => seats[1]?.tools[1] === 'granite');
    anns.send({ type: 'setup.start' });
    const starting = await anns.setup(({ phase }) => phase === 'starting');
    expect(starting.seats.map(({ name }) => name)).toEqual(['Ann', 'Bea', 'Computer 1']);

    // The game master's page makes the board. One from before an update is refused.
    const board = generateBoard(starting.seed, 3, DEFAULT_CONFIG);
    anns.send({ type: 'gm.board', stamp: 'old', seed: starting.seed, board });
    expect(await anns.next('error')).toMatchObject({ code: 'out_of_date' });
    anns.send({ type: 'gm.board', stamp: starting.stamp, seed: starting.seed, board });
    expect((await beas.setup((setup) => setup.board !== null)).board).toEqual(board);
    anns.send({ type: 'gm.computerTools', seat: starting.seats[2]!.id, tools: ['slate', 'slate'] });

    const [forAnn, forBea] = await Promise.all([anns.next('game.state'), beas.next('game.state')]);
    expect(forAnn).toEqual(forBea);
    expect(forAnn.game.start.board).toEqual(board);
    expect(forAnn.game.start.players.map(({ tools }) => tools.map(({ rock }) => rock))).toEqual([['sand', 'clay'], ['ice', 'granite'], ['slate', 'slate']]);
    expect(new Set(forAnn.game.start.market.map((tool) => tool?.rock)).size).toBe(5);

    // A page that opens it later finds it as it is. Cal, who does not play in it, is not sent the game.
    const later = await bea.open(`/api/games/${id}`);
    expect((await later.next('game.state')).game).toEqual(forBea.game);
    expect((await cals.setup(({ phase }) => phase === 'started')).phase).toBe('started');
    await expect(Promise.race([cals.next('game.state'), new Promise((_, no) => setTimeout(() => no(new Error('nothing came')), 200))])).rejects.toThrow('nothing came');
    for (const socket of [annsList, beasList, anns, beas, cals, later]) socket.close();
  });

  it('is refused with a sentence where it is no game, and is not there where nobody made one', async () => {
    const dan = await register(site, 'Dan');
    const list = await dan.open('/api/lobby');
    list.send({ type: 'lobby.create', game: { ...game('x'), days: 2 } });
    expect(await list.next('error')).toMatchObject({ message: 'A game lasts 1, 3, 7 or 14 days.' });
    list.send({ type: 'setup.start' });
    expect(await list.next('error')).toMatchObject({ code: 'invalid' });
    const nowhere = await dan.open('/api/games/nosuchgame');
    expect(await nowhere.next('error')).toMatchObject({ code: 'game_not_found' });
    list.close();
    nowhere.close();
  });
});
