import { DEFAULT_CONFIG } from '@digdug/config';
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { Hand } from './hand.ts';
import { type Fingers, fingers, type Lie, type Place, zoomed, zoomRange } from './zoom.ts';

const { zoom_max, zoom_of_wheel, finger_rest_seconds } = DEFAULT_CONFIG.engineering.game_page;

/** On the page while the browser itself shows it zoomed. The page's styles then leave two fingers to the browser. */
const PAGE_ZOOMED = 'data-page-zoomed';

const between = (a: Touch, b: Touch): Fingers => fingers({ x: a.clientX, y: a.clientY }, { x: b.clientX, y: b.clientY });

interface Props {
  /** How many times as wide as the screen the board is when it opens. */
  readonly screens: number;
  readonly children: ReactNode;
}

/**
 * The board of a game, which may be wider than the screen. One finger scrolls
 * it, together with the page, as the browser scrolls anything. Two fingers zoom
 * it, and so does a mouse wheel with Ctrl, which is also what a trackpad sends.
 * A finger that only rests on the screen counts for nothing (hand.ts).
 *
 * While the fingers move, the board is only stretched, which any phone does
 * smoothly. It is drawn at its new size when they let go.
 */
export function Zoomable({ screens, children }: Props) {
  const pane = useRef<HTMLDivElement>(null);
  const [zoom, setZoom] = useState(1);

  // It opens on its middle, so that both sides are seen to go on.
  useLayoutEffect(() => {
    const page = pane.current?.parentElement;
    if (page) page.scrollLeft = (page.scrollWidth - page.clientWidth) / 2;
  }, []);

  useEffect(() => {
    const board = pane.current;
    const page = board?.parentElement;
    if (!board || !page) return undefined;

    let now = 1;
    const lie = (): Lie => {
      const { left, top } = board.getBoundingClientRect();
      return { zoom: now, corner: { x: left, y: top } };
    };
    const range = () => {
      const { marginLeft, marginRight } = getComputedStyle(board);
      const room = page.clientWidth - Number.parseFloat(marginLeft) - Number.parseFloat(marginRight);
      return zoomRange(board.offsetWidth / now, room, zoom_max);
    };
    /** Draws the board at its new size, and scrolls to where it should lie. */
    const settle = (to: Lie): void => {
      board.style.transform = '';
      now = to.zoom;
      flushSync(() => setZoom(now));
      const { corner } = lie();
      page.scrollBy(corner.x - to.corner.x, corner.y - to.corner.y);
    };

    const hand = new Hand(finger_rest_seconds);
    let pinch: {
      readonly ids: readonly [number, number];
      readonly from: Fingers;
      readonly lie: Lie;
      readonly scrolled: Place;
      /** Where the board should lie now, or null while the fingers have not moved. */
      to: Lie | null;
    } | null = null;

    /** Two fingers are the browser's to use if they came down on a page that it has zoomed. */
    let forBrowser = false;

    /** The two fingers of the pinch that is under way, or null if either is gone. */
    const pinching = ({ touches }: TouchEvent): Fingers | null => {
      const [a, b] = (pinch?.ids ?? []).map((id) => Array.from(touches).find(({ identifier }) => identifier === id));
      return a && b ? between(a, b) : null;
    };
    /** Begins to pinch if two fingers are at work, one of them on the board at least. */
    const begin = (event: TouchEvent): void => {
      if (forBrowser) return;
      const [a, b] = hand.atWork(event);
      if (!a || !b || ![a, b].some(({ target }) => board.contains(target as Node))) return;
      pinch = { ids: [a.identifier, b.identifier], from: between(a, b), lie: lie(), scrolled: { x: page.scrollLeft, y: page.scrollTop }, to: null };
    };
    const finish = (): void => {
      if (pinch?.to) settle(pinch.to);
      pinch = null;
    };

    const start = (event: TouchEvent): void => {
      // A pinch whose fingers went away unseen must not hold on to the board.
      if (pinch !== null && (pinching(event) === null || hand.atWork(event).length < 2)) finish();
      hand.moved(event);
      forBrowser = page.hasAttribute(PAGE_ZOOMED);
      if (pinch === null) begin(event);
    };
    const move = (event: TouchEvent): void => {
      hand.moved(event);
      if (pinch === null) begin(event);
      const to = pinching(event);
      if (pinch === null || to === null) return;
      if (event.cancelable) event.preventDefault();
      pinch.to = zoomed(pinch.lie, to.apart / pinch.from.apart, pinch.from.middle, to.middle, range());
      // A scroll that was under way when the second finger came down may still move the page.
      const x = pinch.to.corner.x - pinch.lie.corner.x + page.scrollLeft - pinch.scrolled.x;
      const y = pinch.to.corner.y - pinch.lie.corner.y + page.scrollTop - pinch.scrolled.y;
      board.style.transform = `translate(${x}px, ${y}px) scale(${pinch.to.zoom / pinch.lie.zoom})`;
    };
    const end = (event: TouchEvent): void => {
      hand.lifted(event);
      const lifted = Array.from(event.changedTouches).some(({ identifier }) => pinch?.ids.includes(identifier));
      if (pinch === null || (!lifted && pinching(event) !== null)) return;
      // Letting go of the board after a zoom is not a tap on it. Any other touch may be one, and is left alone.
      if (pinch.to !== null && event.cancelable) event.preventDefault();
      finish();
    };
    const wheel = (event: WheelEvent): void => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const at = { x: event.clientX, y: event.clientY };
      settle(zoomed(lie(), Math.exp(-event.deltaY * zoom_of_wheel), at, at, range()));
    };

    const listening = new AbortController();
    const options = { passive: false, signal: listening.signal };
    // On the whole page, since one finger of a pinch may come down beside the board.
    page.addEventListener('touchstart', start, options);
    page.addEventListener('touchmove', move, options);
    page.addEventListener('touchend', end, options);
    page.addEventListener('touchcancel', end, options);
    board.addEventListener('wheel', wheel, options);

    const seen = window.visualViewport;
    // A phone whose pixels do not come out even may show a page that nobody has zoomed at a hair more than 1.
    const pageZoomed = () => page.toggleAttribute(PAGE_ZOOMED, (seen?.scale ?? 1) > 1.01);
    pageZoomed();
    seen?.addEventListener('resize', pageZoomed, options);
    return () => listening.abort();
  }, []);

  return (
    <div ref={pane} className="play-board" style={{ '--screens': screens, '--zoom': zoom } as CSSProperties}>
      {children}
    </div>
  );
}
