import { DEFAULT_CONFIG } from '@digdug/config';
import { type ClientMessage, decodeServerMessage, encodeMessage, type ServerMessage } from '@digdug/protocol';
import { useEffect, useMemo, useRef, useState } from 'react';

const { first, most } = DEFAULT_CONFIG.engineering.online.reconnect_seconds;

export interface Channel {
  /** False if there is no connection, and then nothing was sent. */
  readonly send: (message: ClientMessage) => boolean;
  readonly close: () => void;
}

interface Listener {
  readonly onOpen: () => void;
  readonly onMessage: (message: ServerMessage) => void;
  /** The connection went, or did not come about. It is tried again. */
  readonly onLost: (wasOpen: boolean) => void;
}

/** What a channel is made of, so that a test can stand in for the browser. */
export interface Browser {
  readonly socket: (path: string) => WebSocket;
  readonly afterSeconds: (seconds: number, next: () => void) => void;
}

const BROWSER: Browser = {
  socket: (path) => {
    const url = new URL(path, window.location.href);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';
    return new WebSocket(url);
  },
  afterSeconds: (seconds, next) => void setTimeout(next, seconds * 1000),
};

/** The wait before the next try, twice as long after each that failed. */
export function secondsBeforeTry(failed: number): number {
  return Math.min(most, first * 2 ** failed);
}

/**
 * A socket that comes back by itself (GDD §11.4). The server sends everything
 * again each time it opens, so nothing that was missed has to be asked for.
 */
export function openChannel(path: string, { onOpen, onMessage, onLost }: Listener, browser: Browser = BROWSER): Channel {
  let closed = false;
  let failed = 0;
  let socket: WebSocket;
  const open = (): void => {
    if (closed) return;
    const own = browser.socket(path);
    let wasOpen = false;
    socket = own;
    own.onopen = () => {
      if (closed) return;
      wasOpen = true;
      failed = 0;
      onOpen();
    };
    own.onmessage = ({ data }) => {
      if (!closed) onMessage(decodeServerMessage(String(data)));
    };
    own.onclose = () => {
      if (closed) return;
      browser.afterSeconds(secondsBeforeTry(failed++), open);
      onLost(wasOpen);
    };
  };
  open();
  return {
    send: (message) => {
      if (closed || socket.readyState !== 1) return false;
      socket.send(encodeMessage(message));
      return true;
    },
    close: () => {
      closed = true;
      socket.close();
    },
  };
}

interface Connection {
  /** How often it has opened, or 0 while it is not open. A new number means that everything is sent again. */
  readonly opened: number;
  readonly send: (message: ClientMessage) => boolean;
}

/** A channel for as long as the page shows. `onRefused` hears of a try that never opened: the login may be over. */
export function useChannel(path: string, onMessage: (message: ServerMessage) => void, onRefused: () => void): Connection {
  const [opened, setOpened] = useState(0);
  const channel = useRef<Channel | null>(null);
  const latest = useRef({ onMessage, onRefused });
  useEffect(() => {
    latest.current = { onMessage, onRefused };
  });
  useEffect(() => {
    let times = 0;
    channel.current = openChannel(path, {
      onOpen: () => setOpened(++times),
      onMessage: (message) => latest.current.onMessage(message),
      onLost: (wasOpen) => {
        setOpened(0);
        if (!wasOpen) latest.current.onRefused();
      },
    });
    return () => channel.current?.close();
  }, [path]);
  return useMemo(() => ({ opened, send: (message) => channel.current?.send(message) ?? false }), [opened]);
}
