/** An account's id. It never changes and says nothing about the person. */
export type UserId = string;

/** Someone who is logged in. */
export interface User {
  readonly id: UserId;
  /** As typed when registering. Capitals do not make a different one (GDD §11.3). */
  readonly username: string;
}

export interface PasswordCredentials {
  readonly method: 'password';
  readonly username: string;
  readonly password: string;
}

/**
 * How someone proves who they are. Stronger security joins this union with a
 * provider of its own, and nothing else changes (GDD §11.3).
 */
export type Credentials = PasswordCredentials;

export type AccountRefusal = 'username_invalid' | 'password_invalid' | 'username_taken' | 'wrong_credentials' | 'bad_request';

/** What registering and logging in answer when they are refused. */
export interface AccountFailure {
  readonly reason: AccountRefusal;
  /** A sentence the page shows as it is. */
  readonly message: string;
}
