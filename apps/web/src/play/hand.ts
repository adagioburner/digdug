/** What a touch event says that a hand needs to know. */
export interface Touches<Finger extends { readonly identifier: number } = Touch> {
  readonly timeStamp: number;
  readonly touches: ArrayLike<Finger>;
  readonly changedTouches: ArrayLike<Finger>;
}

/**
 * The fingers that are at work on the screen: those that came down or moved a
 * moment ago. A browser's own list of touches is not enough to tell. It may
 * hold a finger that only rests on the edge of the phone, or one that is long
 * gone, if the browser was never told that it lifted. Counted as a second
 * finger, either would turn every drag into a zoom and swallow every tap.
 */
export class Hand {
  readonly #restSeconds: number;
  /** When each finger last came down or moved, by the clock of the events. */
  readonly #seen = new Map<number, number>();

  /** A finger that has been still for `restSeconds` is at rest. */
  constructor(restSeconds: number) {
    this.#restSeconds = restSeconds;
  }

  /** Fingers came down, or moved. */
  moved({ changedTouches, timeStamp }: Touches<{ readonly identifier: number }>): void {
    for (const { identifier } of Array.from(changedTouches)) this.#seen.set(identifier, timeStamp);
  }

  /** Fingers lifted, or were taken away. */
  lifted({ changedTouches }: Touches<{ readonly identifier: number }>): void {
    for (const { identifier } of Array.from(changedTouches)) this.#seen.delete(identifier);
  }

  atWork<Finger extends { readonly identifier: number }>({ touches, timeStamp }: Touches<Finger>): Finger[] {
    return Array.from(touches).filter(({ identifier }) => {
      const seen = this.#seen.get(identifier);
      return seen !== undefined && timeStamp - seen < this.#restSeconds * 1000;
    });
  }
}
