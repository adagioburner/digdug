/**
 * Hashing passwords, and login tokens. Nothing outside this folder sees either
 * a password or its hash (GDD §11.3).
 *
 * PBKDF2 with SHA-256 is what Cloudflare's runtime has of its own. A stored hash
 * names its method, its rounds and its salt, so each can change later without
 * locking out the accounts from before.
 */
export interface PasswordHash {
  readonly method: 'pbkdf2-sha256';
  readonly rounds: number;
  /** Both as base64. */
  readonly salt: string;
  readonly hash: string;
}

const SALT_BYTES = 16;
const HASH_BITS = 256;
const TOKEN_BYTES = 32;

export async function hashPassword(password: string, rounds: number): Promise<PasswordHash> {
  const salt = crypto.getRandomValues(new Uint8Array(SALT_BYTES));
  return { method: 'pbkdf2-sha256', rounds, salt: toText(salt), hash: toText(await derive(password, salt, rounds)) };
}

export async function isPassword(password: string, { rounds, salt, hash }: PasswordHash): Promise<boolean> {
  return sameBytes(await derive(password, fromText(salt), rounds), fromText(hash));
}

/** A login's token, which nobody can guess. */
export function newToken(): string {
  return toText(crypto.getRandomValues(new Uint8Array(TOKEN_BYTES)))
    .replaceAll('+', '-')
    .replaceAll('/', '_')
    .replaceAll('=', '');
}

/** What is stored of a token, so that a copy of the store lets nobody in. */
export async function hashToken(token: string): Promise<string> {
  return toText(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(token))));
}

async function derive(password: string, salt: Uint8Array<ArrayBuffer>, iterations: number): Promise<Uint8Array> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, ['deriveBits']);
  return new Uint8Array(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, HASH_BITS));
}

/** Takes as long whether they differ early or late. */
function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  let different = a.length ^ b.length;
  for (const [i, byte] of a.entries()) different |= byte ^ (b[i] ?? 0);
  return different === 0;
}

function toText(bytes: Uint8Array): string {
  return btoa(String.fromCharCode(...bytes));
}

function fromText(text: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(text), (char) => char.charCodeAt(0));
}
