import type { Locator, Page } from '@playwright/test';

/** What the browser tests do with a page, as a person with a phone would. What to tap is read from the page and from nothing else. */

/** Everything the page draws at random comes from here, so that every run is the same game. */
function sameRandomNumbersEveryTime(): void {
  let state = 1;
  crypto.getRandomValues = <T extends ArrayBufferView | null>(array: T): T => {
    if (array instanceof Uint32Array) {
      for (let i = 0; i < array.length; i++) {
        state = (Math.imul(state, 1664525) + 1013904223) >>> 0;
        array[i] = state;
      }
    }
    return array;
  };
}

export const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true });

/** A button of the turn. It is there twice, above the board and below it: this is the one above. */
export const turnButton = (page: Page, name: string): Locator => page.locator('.turn-bar').first().getByRole('button', { name, exact: true });

export async function chooseTools(page: Page, seat: number, rocks: readonly string[]): Promise<void> {
  await page.locator('.seat').nth(seat).locator('.tool').first().tap();
  for (const rock of rocks) await page.locator('.rocks-to-choose').getByRole('button', { name: rock }).tap();
}

/** Every player's money, as their cards show it. */
export async function money(page: Page): Promise<number[]> {
  return (await page.locator('.card .money').allInnerTexts()).map(Number);
}

/** Digs a hex, which is one tap. The reference game counts columns and rows from 1. */
export async function dig(page: Page, column: number, row: number): Promise<void> {
  await page.locator(`[data-col="${column - 1}"][data-row="${row - 1}"]`).tap();
}

/** A hex the page says can be dug now: one beside a nugget if there is one, or else the first. */
function hexToDig(page: Page): Promise<string | null> {
  return page.locator('.play-board').evaluate((board) => {
    const middle = (hex: Element): readonly [number, number] => {
      const { x, y, width, height } = (hex as SVGGraphicsElement).getBBox();
      return [x + width / 2, y + height / 2];
    };
    const nuggets = [...board.querySelectorAll('[data-cell="nugget"]')].map(middle);
    const hexes = [...board.querySelectorAll('[data-dig]')];
    const besideGold = hexes.find((hex) => {
      const [x, y] = middle(hex);
      const across = (hex as SVGGraphicsElement).getBBox().height;
      return nuggets.some(([goldX, goldY]) => Math.hypot(goldX - x, goldY - y) < 1.1 * across);
    });
    return (besideGold ?? hexes[0])?.getAttribute('data-hex') ?? null;
  });
}

/** Buys the cheapest tool of the market that can be bought. False if none can. */
async function buyCheapest(page: Page): Promise<boolean> {
  const offers = page.locator('.market button:enabled');
  const prices = (await offers.locator('.price').allInnerTexts()).map(Number);
  if (prices.length === 0) return false;
  await offers.nth(prices.indexOf(Math.min(...prices))).tap();
  const toGo = page.locator('.to-go button');
  if ((await toGo.count()) > 0) await toGo.first().tap();
  return true;
}

/** Does one thing in the turn of the person on turn: digs, or else ends the turn, or else buys, or else passes. It says what. */
export async function playOn(page: Page): Promise<'digs' | 'ends' | 'purchases' | 'passes'> {
  const hex = await hexToDig(page);
  if (hex !== null) {
    await page.locator(`[data-hex="${hex}"]`).tap();
    return 'digs';
  }
  if (await turnButton(page, 'End turn').isVisible()) {
    await turnButton(page, 'End turn').tap();
    return 'ends';
  }
  if (await buyCheapest(page)) return 'purchases';
  await turnButton(page, 'Pass').tap();
  await page.getByRole('dialog').getByRole('button', { name: 'Pass', exact: true }).tap();
  return 'passes';
}

/** Has a page draw the same numbers every time, and fail its test if anything in it goes wrong. */
export async function watched(page: Page): Promise<void> {
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.addInitScript(sameRandomNumbersEveryTime);
}
