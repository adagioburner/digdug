import { expect, type Locator, type Page, test } from '@playwright/test';

import { resume } from '../src/game/kept.ts';

/**
 * A whole game played by taps on the built pages, as two people with one phone
 * would play it. What to tap is read from the page and from nothing else.
 */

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

const button = (page: Page, name: string): Locator => page.getByRole('button', { name, exact: true });

/** A button of the turn. It is there twice, above the board and below it: this is the one above. */
const turnButton = (page: Page, name: string): Locator => page.locator('.turn-bar').first().getByRole('button', { name, exact: true });

async function chooseTools(page: Page, seat: number, rocks: readonly string[]): Promise<void> {
  await page.locator('.seat').nth(seat).locator('.tool').first().tap();
  for (const rock of rocks) await page.locator('.rocks-to-choose').getByRole('button', { name: rock }).tap();
}

/** Every player's money, as their cards show it. */
async function money(page: Page): Promise<number[]> {
  return (await page.locator('.card .money').allInnerTexts()).map(Number);
}

/** Digs a hex, which is one tap. The reference game counts columns and rows from 1. */
async function dig(page: Page, column: number, row: number): Promise<void> {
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

type Places = readonly (readonly [number, number])[];

/** A hand for a page: it moves fingers from some places on the screen to others, in small steps as a hand would. */
async function handOn(page: Page): Promise<(from: Places, to: Places) => Promise<void>> {
  const devtools = await page.context().newCDPSession(page);
  return async (from, to) => {
    const send = (type: 'touchStart' | 'touchMove' | 'touchEnd', share: number, count = from.length) =>
      devtools.send('Input.dispatchTouchEvent', {
        type,
        touchPoints: from.slice(0, count).map(([x, y], id) => {
          const [toX, toY] = to[id] as readonly [number, number];
          return { x: x + share * (toX - x), y: y + share * (toY - y), id };
        }),
      });
    for (let count = 1; count <= from.length; count++) await send('touchStart', 0, count);
    for (let step = 1; step <= 10; step++) {
      await send('touchMove', step / 10);
      await page.evaluate(() => new Promise(requestAnimationFrame));
    }
    // Fingers that rest before they let go leave nothing rolling on.
    await page.waitForTimeout(150);
    await send('touchEnd', 1, 0);
  };
}

/** How far in the browser itself has zoomed the page. */
const pageZoom = (page: Page): Promise<number> => page.evaluate(() => window.visualViewport?.scale ?? 1);

test.beforeEach(async ({ page }) => {
  // Nothing may go wrong quietly.
  page.on('pageerror', (error) => {
    throw error;
  });
  await page.addInitScript(sameRandomNumbersEveryTime);
});

test('two players set up a game, play it to its end on one phone, and start another', async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto('/');

  await test.step('New game waits for everyone to choose their tools', async () => {
    await page.getByLabel('Board', { exact: true }).fill('digdug');
    await page.getByLabel('Name of Player 1').fill('Ann');
    await page.getByLabel('Name of Player 2').fill('Ben');
    await page.locator('.seat .picture').nth(1).tap();
    await expect(page.getByRole('button', { name: /taken by Ann/ })).toBeDisabled();
    await page.locator('.pictures-to-choose button').last().tap();
    await expect(button(page, 'Start')).toBeDisabled();
    await chooseTools(page, 0, ['clay', 'sand']);
    await expect(page.getByText('Still to choose tools: Ben.')).toBeVisible();
    await chooseTools(page, 1, ['clay', 'sand']);
    await button(page, 'Start').tap();
  });

  await test.step("Ann's first turn is the reference game's (golden/games/digdug-2-players.txt)", async () => {
    await expect(page.getByRole('status')).toHaveText('Ann’s turn');
    expect(await money(page)).toEqual([50, 50]);
    const left = page.locator('.tools-left').first().locator('.tool');
    const bens = page.locator('.tools-left').first().locator('.others [data-seat="1"] ul li');
    await expect(left).toHaveText(['clay', 'sand']);
    await expect(bens).toHaveText(['clay', 'sand']);
    await dig(page, 20, 1);
    await expect(left).toHaveCount(1);
    await expect(bens).toHaveCount(2);
    expect(await money(page)).toEqual([50, 50]);
    // The next one takes Ben's tool, for a coin.
    await dig(page, 20, 2);
    await expect(left).toHaveCount(1);
    await expect(bens).toHaveCount(1);
    expect(await money(page)).toEqual([49, 51]);
    await dig(page, 20, 3);
    expect(await money(page)).toEqual([54, 51]);
  });

  await test.step('a tap on a hex that cannot be dug does nothing', async () => {
    const empty = page.locator('[data-cell="empty"]');
    const before = await empty.count();
    await page.locator('[data-hex]:not([data-dig])').last().tap();
    await page.locator('[data-cell="nugget"]').first().tap();
    await expect(empty).toHaveCount(before);
    expect(await money(page)).toEqual([54, 51]);
  });

  await test.step('Start over takes the whole turn back, and it can be played again', async () => {
    const market = await page.locator('.market').innerText();
    await page.locator('.market button').first().tap();
    await expect(page.locator('.market .sold')).toHaveCount(1);
    expect(await money(page)).toEqual([44, 51]);
    await turnButton(page, 'Start over').tap();
    expect(await money(page)).toEqual([50, 50]);
    expect(await page.locator('.market').innerText()).toBe(market);
    await expect(page.locator('[data-cell="empty"]')).toHaveCount(0);
    await expect(turnButton(page, 'Start over')).toBeDisabled();
    for (const row of [1, 2, 3]) await dig(page, 20, row);
    expect(await money(page)).toEqual([54, 51]);
    await turnButton(page, 'End turn').tap();
    await expect(page.getByRole('status')).toHaveText('Ben’s turn');
    await expect(page.locator('.market .price')).toHaveText(['9', '9', '9', '9', '9']);
  });

  await test.step('a reload brings the same game back', async () => {
    const market = await page.locator('.market').innerText();
    await page.reload();
    expect(await money(page)).toEqual([54, 51]);
    expect(await page.locator('.market').innerText()).toBe(market);
    await expect(page.locator('[data-cell="empty"]')).toHaveCount(4);
    await expect(page.locator('.card.on-turn .name')).toHaveText('Ben');
  });

  await test.step('a pass and New game both ask first', async () => {
    await turnButton(page, 'Pass').tap();
    await expect(page.getByRole('dialog')).toContainText('Ben has done nothing this turn, so ending it is a pass.');
    await button(page, 'Go back').tap();
    await button(page, 'Menu').tap();
    await button(page, 'New game').tap();
    await button(page, 'Keep playing').tap();
    expect(await money(page)).toEqual([54, 51]);
  });

  const done = { digs: 0, purchases: 0, passes: 0 };
  await test.step('they play on to the end', async () => {
    const result = page.getByRole('dialog').getByRole('heading', { name: /win/ });
    const heights = new Set<number>();
    // Far more than a game of two takes, so that a game that never ends fails here.
    for (let taps = 0; taps < 1000 && !(await result.isVisible()); taps++) {
      heights.add(await page.locator('.tools-left').first().evaluate((band) => band.getBoundingClientRect().height));
      const hex = await hexToDig(page);
      if (hex !== null) {
        await page.locator(`[data-hex="${hex}"]`).tap();
        done.digs++;
      } else if (await turnButton(page, 'End turn').isVisible()) {
        await turnButton(page, 'End turn').tap();
      } else if (await buyCheapest(page)) {
        done.purchases++;
      } else {
        await turnButton(page, 'Pass').tap();
        await page.getByRole('dialog').getByRole('button', { name: 'Pass', exact: true }).tap();
        done.passes++;
      }
    }
    await expect(result).toBeVisible();
    // The game went through everything a turn is made of.
    expect(done.digs).toBeGreaterThan(50);
    expect(done.purchases).toBeGreaterThan(0);
    // The tools beside the board take the same room all along, so that no dig moves the board (Q61).
    expect([...heights]).toHaveLength(1);
  });

  await test.step('the end card says what the rules engine says of the same game', async () => {
    const kept = await page.evaluate(() => localStorage.getItem('digdug.game.1'));
    const game = resume({ getItem: () => kept, setItem: () => {}, removeItem: () => {} });
    const state = game?.view().state;
    expect(state?.result).toBeTruthy();
    const names = ['Ann', 'Ben'];
    const standing = (state?.players ?? []).map((player, seat) => ({ name: names[seat], coins: player.money, won: state?.result?.winners.includes(seat) }));
    const shown = await page.locator('.end li').evaluateAll((rows) =>
      rows.map((row) => ({
        name: row.querySelector('.name')?.textContent,
        coins: Number.parseInt(row.querySelector('.money')?.textContent ?? '', 10),
        won: row.classList.contains('winner'),
      })),
    );
    expect(shown).toEqual(standing.sort((a, b) => b.coins - a.coins));
    expect(await money(page)).toEqual((state?.players ?? []).map((player) => player.money));
  });

  await test.step('the next New game has the same players, and no tools yet', async () => {
    await page.getByRole('dialog').getByRole('button', { name: 'New game' }).tap();
    await expect(page.getByLabel('Name of Ann')).toHaveValue('Ann');
    await expect(page.getByLabel('Name of Ben')).toHaveValue('Ben');
    await expect(page.locator('.seat .tool', { hasText: 'tool' })).toHaveCount(4);
    await expect(button(page, 'Start')).toBeDisabled();
    await page.reload();
    await expect(button(page, 'Start')).toBeDisabled();
  });
});

/** Starts a game of two on the board of the seed `digdug`, by taps. */
async function startAGame(page: Page): Promise<void> {
  await page.goto('/');
  await page.getByLabel('Board', { exact: true }).fill('digdug');
  for (const seat of [0, 1]) await chooseTools(page, seat, ['clay', 'sand']);
  await button(page, 'Start').tap();
}

/** Where something lies on the screen. */
async function lie(place: Locator): Promise<{ x: number; y: number; width: number; height: number }> {
  const box = await place.boundingBox();
  if (box === null) throw new Error('it is not on the page');
  return box;
}

test('fingers scroll the board every way and zoom it, and dig nothing by it', async ({ page }) => {
  await startAGame(page);
  const board = page.locator('.play-board');
  const market = page.locator('.market');
  const screen = page.viewportSize()?.width ?? 0;
  const move = await handOn(page);

  await test.step('it opens 10 across, on its middle, and goes on at both sides', async () => {
    const { x, width } = await lie(board);
    expect(width).toBeGreaterThan(1.9 * screen);
    // A page scrolls by whole pixels.
    expect(Math.abs(x + width / 2 - screen / 2)).toBeLessThanOrEqual(1);
  });

  await test.step('one finger takes it up and sideways at once, and the market does not go sideways', async () => {
    const [before, marketBefore] = [await lie(board), await lie(market)];
    await move([[250, 600]], [[130, 480]]);
    await expect.poll(async () => (await lie(board)).x).toBeLessThan(before.x - 60);
    expect((await lie(board)).y).toBeLessThan(before.y - 60);
    expect((await lie(market)).x).toBe(marketBefore.x);
  });

  const hexAt = (x: number, y: number): Promise<string | null> =>
    page.evaluate(([left, top]) => document.elementFromPoint(left as number, top as number)?.getAttribute('data-hex') ?? null, [x, y]);
  await test.step('two fingers zoom in on what is between them', async () => {
    const before = await lie(board);
    const hex = await hexAt(180, 450);
    expect(hex).not.toBeNull();
    await move([[140, 450], [220, 450]], [[110, 450], [250, 450]]);
    await expect.poll(async () => (await lie(board)).width / before.width).toBeCloseTo(140 / 80, 1);
    expect(await hexAt(180, 450)).toBe(hex);
  });

  await test.step('and out, until its whole width is on the screen and no further', async () => {
    await move([[40, 450], [320, 450]], [[170, 450], [190, 450]]);
    await expect.poll(async () => (await lie(board)).width).toBeLessThanOrEqual(screen);
    const { x, width } = await lie(board);
    expect(x).toBeGreaterThanOrEqual(0);
    expect(width).toBeGreaterThan(0.95 * screen);
  });

  await expect(page.locator('[data-cell="empty"]')).toHaveCount(0);
  await expect(turnButton(page, 'Pass')).toBeVisible();
});

test('a finger that the browser still lists after it has gone neither zooms the board nor stops a tap', async ({ page }) => {
  await startAGame(page);
  const board = page.locator('.play-board');
  const move = await handOn(page);
  // What fits a phone of 2026-12-28 on which one finger zoomed and no tap dug, until the page was loaded again.
  await page.evaluate(() => {
    const listed = Object.getOwnPropertyDescriptor(TouchEvent.prototype, 'touches')?.get as () => TouchList;
    const target = document.querySelector('.play-board svg') as Element;
    const gone = new Touch({ identifier: 99, target, clientX: 60, clientY: 600 });
    Object.defineProperty(TouchEvent.prototype, 'touches', {
      get(this: TouchEvent) {
        return [gone, ...listed.call(this)];
      },
    });
  });

  const before = await lie(board);
  await move([[250, 600]], [[250, 480]]);
  await expect.poll(async () => (await lie(board)).y).toBeLessThan(before.y - 60);
  expect((await lie(board)).width).toBe(before.width);
  await dig(page, 20, 1);
  await expect(page.locator('[data-cell="empty"]')).toHaveCount(1);

  await move([[140, 450], [220, 450]], [[110, 450], [250, 450]]);
  await expect.poll(async () => (await lie(board)).width / before.width).toBeCloseTo(140 / 80, 1);
  await dig(page, 20, 2);
  await expect(page.locator('[data-cell="empty"]')).toHaveCount(2);
});

test('two fingers zoom the board and never the page, wherever they come down', async ({ page }) => {
  await startAGame(page);
  const board = page.locator('.play-board');
  const move = await handOn(page);
  const before = await lie(board);
  const market = await lie(page.locator('.market'));

  await test.step('both beside the board: nothing', async () => {
    await move([[160, market.y + 40], [240, market.y + 40]], [[60, market.y + 40], [340, market.y + 40]]);
    expect(await pageZoom(page)).toBe(1);
    expect((await lie(board)).width).toBe(before.width);
  });

  await test.step('one on the market and one on the board: the board', async () => {
    const apart = before.y - market.y;
    await move([[200, market.y + 60], [200, before.y + 60]], [[200, market.y + 30], [200, before.y + 90]]);
    await expect.poll(async () => (await lie(board)).width / before.width).toBeCloseTo((apart + 60) / apart, 2);
    expect(await pageZoom(page)).toBe(1);
  });
  await expect(page.locator('[data-cell="empty"]')).toHaveCount(0);
});

test('a page that the browser has zoomed can be zoomed out again on the board', async ({ page }) => {
  await startAGame(page);
  const board = page.locator('.play-board');
  const move = await handOn(page);
  const before = await lie(board);
  // New game lets the browser zoom, and the play screen opens as zoomed as New game was.
  await (await page.context().newCDPSession(page)).send('Emulation.setPageScaleFactor', { pageScaleFactor: 2 });
  await expect(page.locator('main.play')).toHaveAttribute('data-page-zoomed');
  await move([[40, 600], [340, 600]], [[180, 600], [200, 600]]);
  await expect.poll(() => pageZoom(page)).toBe(1);
  await expect(page.locator('main.play')).not.toHaveAttribute('data-page-zoomed');
  expect((await lie(board)).width).toBe(before.width);
});

test('the board page is still there, one tap from New game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'The board page' }).tap();
  await expect(page).toHaveURL(/page=board/);
  await expect(page.locator('[data-hex]').first()).toBeVisible();
});
