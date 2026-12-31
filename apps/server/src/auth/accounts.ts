import type { Config } from '@digdug/config';
import type { AccountRefusal, Credentials, User, UserId } from '@digdug/protocol';

import { hashPassword, hashToken, isPassword, newToken, type PasswordHash } from './password.ts';

/** Someone who has just logged in, and the token that says so from now on. */
export interface Login {
  readonly user: User;
  readonly token: string;
}

/**
 * Who someone is. The rest of the server knows this and nothing of how it is
 * found out, so that stronger security can take a password's place (GDD §11.3).
 */
export interface AuthProvider {
  register(credentials: Credentials): Promise<Login>;
  logIn(credentials: Credentials): Promise<Login>;
  logOut(token: string): Promise<void>;
  /** Whose token it is, or null if it is nobody's or has run out. */
  userOf(token: string): Promise<User | null>;
}

export interface Account extends User {
  /** What makes two usernames the same one. */
  readonly key: string;
  readonly password: PasswordHash;
  readonly createdAt: number;
}

export interface StoredLogin {
  readonly tokenHash: string;
  readonly user: UserId;
  readonly endsAt: number;
}

export interface AccountStore {
  byKey(key: string): Account | null;
  /** Adds the account unless its key is taken, and says whether it did. */
  add(account: Account): boolean;
  addLogin(login: StoredLogin): void;
  /** The login and whose it is. */
  loginOf(tokenHash: string): { readonly user: User; readonly endsAt: number } | null;
  removeLogin(tokenHash: string): void;
  removeLoginsEndedBy(now: number): void;
}

/** Why someone could not register or log in, with a sentence for them. */
export class AccountError extends Error {
  override readonly name = 'AccountError';
  readonly reason: AccountRefusal;

  constructor(reason: AccountRefusal, message: string) {
    super(message);
    this.reason = reason;
  }
}

/** Usernames and passwords, by the rules of GDD §11.3. */
export function passwordAccounts(store: AccountStore, { play, engineering }: Config, now: () => number, newId: () => UserId): AuthProvider {
  const { username_length, password_min_length, login_days } = play;
  const { password_max_characters, password_hash_rounds } = engineering.online;
  // Letters of any alphabet.
  const usernames = new RegExp(`^[\\p{L}0-9_]{${username_length.min},${username_length.max}}$`, 'u');

  const enter = async (user: User): Promise<Login> => {
    const token = newToken();
    store.removeLoginsEndedBy(now());
    store.addLogin({ tokenHash: await hashToken(token), user: user.id, endsAt: now() + login_days * 24 * 60 * 60 * 1000 });
    return { user: { id: user.id, username: user.username }, token };
  };

  return {
    async register({ username, password }) {
      if (!usernames.test(username)) {
        throw new AccountError('username_invalid', `A username is ${username_length.min} to ${username_length.max} letters, digits or underscores.`);
      }
      if (password.length < password_min_length) {
        throw new AccountError('password_invalid', `A password has at least ${password_min_length} characters.`);
      }
      if (password.length > password_max_characters) {
        throw new AccountError('password_invalid', `A password has at most ${password_max_characters} characters.`);
      }
      const key = keyOf(username);
      const taken = new AccountError('username_taken', 'That username is taken.');
      if (store.byKey(key) !== null) throw taken;
      const account = { id: newId(), username, key, password: await hashPassword(password, password_hash_rounds), createdAt: now() };
      // Someone may have taken it while the password was hashed.
      if (!store.add(account)) throw taken;
      return enter(account);
    },

    async logIn({ username, password }) {
      const account = password.length > password_max_characters ? null : store.byKey(keyOf(username));
      if (account === null || !(await isPassword(password, account.password))) {
        // The same words for both, though registering tells which usernames are taken.
        throw new AccountError('wrong_credentials', 'That username and password do not match.');
      }
      return enter(account);
    },

    async logOut(token) {
      store.removeLogin(await hashToken(token));
    },

    async userOf(token) {
      const login = store.loginOf(await hashToken(token));
      return login === null || login.endsAt <= now() ? null : login.user;
    },
  };
}

/** Capitals make no other name, and neither does the way an accent is typed. */
function keyOf(username: string): string {
  return username.normalize('NFC').toLowerCase();
}
