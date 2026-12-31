import { DatabaseSync } from 'node:sqlite';

import { DEFAULT_CONFIG } from '@digdug/config';
import type { Credentials } from '@digdug/protocol';
import { describe, expect, it } from 'vitest';

import { type Sql, sqlAccounts } from '../src/adapters/sql.ts';
import { AccountError, passwordAccounts } from '../src/auth/accounts.ts';
import { loginCookie, noLoginCookie, tokenIn } from '../src/auth/cookie.ts';

const DAY = 24 * 60 * 60 * 1000;

/** The accounts on a database of their own, and a clock moved by hand. */
function site() {
  const db = new DatabaseSync(':memory:');
  const sql: Sql = {
    exec: (query, ...values) => {
      const rows = db.prepare(query).all(...values);
      return { toArray: () => rows };
    },
  };
  const clock = { now: 0 };
  let made = 0;
  const { engineering } = DEFAULT_CONFIG;
  // A few rounds do for a test. How many there are is part of what is stored.
  const config = { ...DEFAULT_CONFIG, engineering: { ...engineering, online: { ...engineering.online, password_hash_rounds: 10 } } };
  const accounts = passwordAccounts(sqlAccounts(sql), config, () => clock.now, () => `u${++made}`);
  const stored = (): string => JSON.stringify([db.prepare('SELECT * FROM accounts').all(), db.prepare('SELECT * FROM logins').all()]);
  return { accounts, clock, stored };
}

const as = (username: string, password = 'dig dig dig'): Credentials => ({ method: 'password', username, password });

async function reasonOf(attempt: Promise<unknown>): Promise<string> {
  try {
    await attempt;
  } catch (error) {
    if (error instanceof AccountError) return error.reason;
    throw error;
  }
  return 'none';
}

describe('accounts (GDD §11.3)', () => {
  it('are made with a username and a password, and are logged in at once', async () => {
    const { accounts } = site();
    const { user, token } = await accounts.register(as('Андрей_1'));
    expect(user).toEqual({ id: 'u1', username: 'Андрей_1' });
    expect(await accounts.userOf(token)).toEqual(user);
    expect((await accounts.logIn(as('Андрей_1'))).user).toEqual(user);
  });

  it.each(['ab', 'a'.repeat(21), 'with space', 'dash-ed', '', 'a@b.c'])('refuse the username “%s”', async (username) => {
    expect(await reasonOf(site().accounts.register(as(username)))).toBe('username_invalid');
  });

  it('take 3 to 20 characters for a name, and 8 or more for a password', async () => {
    const { accounts } = site();
    await accounts.register(as('abc', '12345678'));
    await accounts.register(as('a'.repeat(20)));
    expect(await reasonOf(accounts.register(as('abd', '1234567')))).toBe('password_invalid');
    expect(await reasonOf(accounts.register(as('abd', 'x'.repeat(201))))).toBe('password_invalid');
  });

  it('are the same whatever the capitals', async () => {
    const { accounts } = site();
    await accounts.register(as('Andrei'));
    expect(await reasonOf(accounts.register(as('aNDREI')))).toBe('username_taken');
    expect((await accounts.logIn(as('ANDREI'))).user.username).toBe('Andrei');
  });

  it('go to one of two who take a name at the same moment', async () => {
    const { accounts } = site();
    const reasons = await Promise.all([reasonOf(accounts.register(as('Andrei'))), reasonOf(accounts.register(as('andrei')))]);
    expect(reasons.sort()).toEqual(['none', 'username_taken']);
  });

  it('say the same of a wrong password and of a name nobody has', async () => {
    const { accounts } = site();
    await accounts.register(as('Andrei'));
    const failures = await Promise.all([as('Andrei', 'dig dig dog'), as('Nobody')].map((each) => accounts.logIn(each).catch(String)));
    expect(failures[0]).toBe(failures[1]);
    expect(failures[0]).toContain('do not match');
  });

  it('stay logged in for 30 days, or until they log out', async () => {
    const { accounts, clock } = site();
    const { user, token } = await accounts.register(as('Andrei'));
    clock.now = 30 * DAY - 1;
    expect(await accounts.userOf(token)).toEqual(user);
    const other = await accounts.logIn(as('Andrei'));
    clock.now = 30 * DAY;
    expect(await accounts.userOf(token)).toBeNull();
    expect(await accounts.userOf(other.token)).toEqual(user);
    await accounts.logOut(other.token);
    expect(await accounts.userOf(other.token)).toBeNull();
  });

  it('are stored without the password or the token', async () => {
    const { accounts, stored } = site();
    const { token } = await accounts.register(as('Andrei', 'a very secret word'));
    expect(stored()).toContain('Andrei');
    expect(stored()).not.toContain('secret');
    expect(stored()).not.toContain(token);
  });
});

describe('the login cookie', () => {
  it('cannot be read by a page, and goes to this site alone', () => {
    expect(loginCookie('abc', 30, true)).toBe('digdug_login=abc; Path=/api; Max-Age=2592000; HttpOnly; SameSite=Strict; Secure');
    expect(noLoginCookie(false)).toBe('digdug_login=; Path=/api; Max-Age=0; HttpOnly; SameSite=Strict');
  });

  it('is found among others', () => {
    const having = (Cookie: string) => tokenIn(new Request('http://site/', { headers: { Cookie } }) as never);
    expect(having('a=b; digdug_login=x_y-z; c=d')).toBe('x_y-z');
    expect(having('digdug_login=')).toBeNull();
    expect(having('not_digdug_login=x')).toBeNull();
  });
});
