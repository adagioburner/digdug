/** A page's time, passed to what thinks and waits in it, so that a test can move it by hand. */
export interface PageClock {
  /** Milliseconds since some fixed moment. */
  readonly now: () => number;
  /** Calls `next` once the page has been drawn again. */
  readonly afterDrawing: (next: () => void) => void;
  readonly afterSeconds: (seconds: number, next: () => void) => void;
}

export const pageClock: PageClock = {
  now: () => performance.now(),
  // A frame's callback runs before the frame is drawn, and a message sent from it after. A hidden page draws no
  // frames, and there it is the message alone, which browsers do not hold back as they do a hidden page's timers.
  afterDrawing: (next) => {
    if (document.visibilityState === 'visible') requestAnimationFrame(() => afterMessage(next));
    else afterMessage(next);
  },
  afterSeconds: (seconds, next) => void setTimeout(next, seconds * 1000),
};

function afterMessage(next: () => void): void {
  const { port1, port2 } = new MessageChannel();
  port1.onmessage = () => {
    port1.close();
    next();
  };
  port2.postMessage(null);
}
