import type { GameListing } from '@digdug/session';

import type { Account, AccountStore } from '../auth/accounts.ts';
import type { PasswordHash } from '../auth/password.ts';

type Value = string | number | null;

/** The part of a Durable Object's SQLite that is used here, so that a test can hand in another. */
export interface Sql {
  exec(query: string, ...values: Value[]): { toArray(): Record<string, unknown>[] };
}

/** The accounts and the logins. SQL in an object waits for nothing, so no two requests cross in the middle of one of these. */
export function sqlAccounts(sql: Sql): AccountStore {
  sql.exec(`CREATE TABLE IF NOT EXISTS accounts (
    id TEXT PRIMARY KEY,
    username TEXT NOT NULL,
    key TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    created_at INTEGER NOT NULL
  )`);
  sql.exec(`CREATE TABLE IF NOT EXISTS logins (
    token_hash TEXT PRIMARY KEY,
    account TEXT NOT NULL REFERENCES accounts (id),
    ends_at INTEGER NOT NULL
  )`);
  sql.exec('CREATE INDEX IF NOT EXISTS logins_by_end ON logins (ends_at)');

  const byKey = (key: string): Account | null => {
    const [row] = sql.exec('SELECT * FROM accounts WHERE key = ?', key).toArray();
    if (row === undefined) return null;
    return {
      id: String(row['id']),
      username: String(row['username']),
      key: String(row['key']),
      password: JSON.parse(String(row['password'])) as PasswordHash,
      createdAt: Number(row['created_at']),
    };
  };

  return {
    byKey,
    add({ id, username, key, password, createdAt }) {
      if (byKey(key) !== null) return false;
      sql.exec(
        'INSERT INTO accounts (id, username, key, password, created_at) VALUES (?, ?, ?, ?, ?)',
        id,
        username,
        key,
        JSON.stringify(password),
        createdAt,
      );
      return true;
    },
    addLogin({ tokenHash, user, endsAt }) {
      sql.exec('INSERT INTO logins (token_hash, account, ends_at) VALUES (?, ?, ?)', tokenHash, user, endsAt);
    },
    loginOf(tokenHash) {
      const [row] = sql
        .exec('SELECT id, username, ends_at FROM logins JOIN accounts ON accounts.id = logins.account WHERE token_hash = ?', tokenHash)
        .toArray();
      if (row === undefined) return null;
      return { user: { id: String(row['id']), username: String(row['username']) }, endsAt: Number(row['ends_at']) };
    },
    removeLogin(tokenHash) {
      sql.exec('DELETE FROM logins WHERE token_hash = ?', tokenHash);
    },
    removeLoginsEndedBy(now) {
      sql.exec('DELETE FROM logins WHERE ends_at <= ?', now);
    },
  };
}

/** A row for each game on the list. */
export interface ListingStore {
  all(): GameListing[];
  put(id: string, listing: GameListing | null): void;
}

export function sqlListings(sql: Sql): ListingStore {
  sql.exec('CREATE TABLE IF NOT EXISTS games (id TEXT PRIMARY KEY, listing TEXT NOT NULL)');
  return {
    all: () =>
      sql
        .exec('SELECT listing FROM games')
        .toArray()
        .map((row) => JSON.parse(String(row['listing'])) as GameListing),
    put(id, listing) {
      if (listing === null) sql.exec('DELETE FROM games WHERE id = ?', id);
      else sql.exec('INSERT OR REPLACE INTO games (id, listing) VALUES (?, ?)', id, JSON.stringify(listing));
    },
  };
}
