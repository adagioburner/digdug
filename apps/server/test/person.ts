import type { ClientMessage, ServerMessage, SetupState, User } from '@digdug/protocol';

import type { Site } from './site.ts';

/** Someone with a browser of their own at the site: their login, and the sockets they open. */
export interface Person {
  readonly user: User;
  readonly cookie: string;
  readonly open: (path: string) => Promise<OpenSocket>;
}

export interface OpenSocket {
  readonly send: (message: ClientMessage) => void;
  /** The next message there is that will do. Those before it are passed over. */
  readonly next: <T extends ServerMessage['type']>(type: T, wanted?: (message: Extract<ServerMessage, { type: T }>) => boolean) => Promise<Extract<ServerMessage, { type: T }>>;
  /** The setup, once it is as wanted. */
  readonly setup: (wanted: (setup: SetupState) => boolean) => Promise<SetupState>;
  readonly close: () => void;
}

export function post(site: Site, path: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(new URL(path, site.url), { method: 'POST', body: JSON.stringify(body), headers });
}

export async function register(site: Site, username: string): Promise<Person> {
  const answer = await post(site, '/api/register', { username, password: 'dig dig dig' });
  if (!answer.ok) throw new Error(await answer.text());
  const cookie = (answer.headers.get('Set-Cookie') ?? '').split(';')[0] ?? '';
  return { user: (await answer.json()) as User, cookie, open: (path) => openSocket(site, path, { Cookie: cookie }) };
}

export async function openSocket(site: Site, path: string, headers: Record<string, string>): Promise<OpenSocket> {
  const url = new URL(path, site.url);
  url.protocol = 'ws:';
  // Node's sockets take headers. The browser's, whose type this is, send the cookie by themselves.
  const socket = new WebSocket(url, { headers } as never);
  const come: ServerMessage[] = [];
  let look = (): void => {};
  socket.onmessage = ({ data }) => {
    come.push(JSON.parse(String(data)) as ServerMessage);
    look();
  };
  await new Promise<void>((resolve, reject) => {
    socket.onopen = () => resolve();
    socket.onerror = () => reject(new Error(`no socket at ${path}`));
  });

  const next: OpenSocket['next'] = (type, wanted = () => true) =>
    new Promise((resolve, reject) => {
      const tooLong = setTimeout(() => reject(new Error(`no ${type} that will do; there came ${JSON.stringify(come).slice(0, 2000)}`)), 5000);
      look = () => {
        const at = come.findIndex((message) => message.type === type && wanted(message as never));
        if (at < 0) return;
        clearTimeout(tooLong);
        look = () => {};
        resolve(come.splice(0, at + 1).at(-1) as never);
      };
      look();
    });
  return {
    send: (message) => socket.send(JSON.stringify(message)),
    next,
    setup: async (wanted) => (await next('setup.state', ({ setup }) => wanted(setup))).setup,
    close: () => socket.close(),
  };
}
