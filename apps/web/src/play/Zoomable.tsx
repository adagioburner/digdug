import { DEFAULT_CONFIG } from '@digdug/config';
import { type CSSProperties, type ReactNode, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

import { type Fingers, fingers, type Lie, type Place, zoomed, zoomRange } from './zoom.ts';

const { zoom_max, zoom_of_wheel } = DEFAULT_CONFIG.engineering.game_page;

interface Props {
  /** How many times as wide as the screen the board is when it opens. */
  readonly screens: number;
  readonly children: ReactNode;
}

/**
 * The board of a game, which may be wider than the screen. One finger scrolls
 * it, together with the page, as the browser scrolls anything. Two fingers zoom
 * it, and so does a mouse wheel with Ctrl, which is also what a trackpad sends.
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

    let pinch: { readonly from: Fingers; readonly lie: Lie; readonly scrolled: Place; to: Lie } | null = null;
    const touching = ({ touches: [a, b] }: TouchEvent): Fingers | null =>
      a && b ? fingers({ x: a.clientX, y: a.clientY }, { x: b.clientX, y: b.clientY }) : null;

    const start = (event: TouchEvent): void => {
      const from = touching(event);
      if (from === null || pinch !== null) return;
      const before = lie();
      pinch = { from, lie: before, scrolled: { x: page.scrollLeft, y: page.scrollTop }, to: before };
    };
    const move = (event: TouchEvent): void => {
      const to = touching(event);
      if (pinch === null || to === null) return;
      if (event.cancelable) event.preventDefault();
      pinch.to = zoomed(pinch.lie, to.apart / pinch.from.apart, pinch.from.middle, to.middle, range());
      // A scroll that was under way when the second finger came down may still move the page.
      const x = pinch.to.corner.x - pinch.lie.corner.x + page.scrollLeft - pinch.scrolled.x;
      const y = pinch.to.corner.y - pinch.lie.corner.y + page.scrollTop - pinch.scrolled.y;
      board.style.transform = `translate(${x}px, ${y}px) scale(${pinch.to.zoom / pinch.lie.zoom})`;
    };
    const end = (event: TouchEvent): void => {
      if (pinch === null) return;
      // Letting go of the board is not a tap on it.
      if (event.cancelable) event.preventDefault();
      if (event.touches.length >= 2) return;
      settle(pinch.to);
      pinch = null;
    };
    const wheel = (event: WheelEvent): void => {
      if (!event.ctrlKey) return;
      event.preventDefault();
      const at = { x: event.clientX, y: event.clientY };
      settle(zoomed(lie(), Math.exp(-event.deltaY * zoom_of_wheel), at, at, range()));
    };

    const listening = new AbortController();
    const options = { passive: false, signal: listening.signal };
    board.addEventListener('touchstart', start, options);
    board.addEventListener('touchmove', move, options);
    board.addEventListener('touchend', end, options);
    board.addEventListener('touchcancel', end, options);
    board.addEventListener('wheel', wheel, options);
    return () => listening.abort();
  }, []);

  return (
    <div ref={pane} className="play-board" style={{ '--screens': screens, '--zoom': zoom } as CSSProperties}>
      {children}
    </div>
  );
}
