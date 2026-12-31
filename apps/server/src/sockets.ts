import type { User } from '@digdug/protocol';

/** The longest message a page has reason to send: the largest board is about 6,000 characters. */
export const LONGEST_MESSAGE = 32_768;

const USER = 'X-Digdug-User';

/** The request for a socket as the Worker hands it on, saying whose it is. It is a new one, so nothing the browser put there gets through. */
export function socketRequest(url: string, user: User): Request {
  return new Request(url, { headers: { Upgrade: 'websocket', [USER]: encodeURIComponent(JSON.stringify(user)) } });
}

/** Whose socket it is, by the Worker's word. */
export function userOfSocket(request: Request): User | null {
  const header = request.headers.get(USER);
  return header === null || request.headers.get('Upgrade') !== 'websocket' ? null : (JSON.parse(decodeURIComponent(header)) as User);
}

/** Closes the server's end of a socket whose page has closed its own. */
export function closeToo(socket: WebSocket, code: number): void {
  try {
    // 1005 and 1006 say that no code was given, and may not be sent.
    socket.close(code === 1005 || code === 1006 ? 1000 : code);
  } catch {
    // It is closed already.
  }
}
