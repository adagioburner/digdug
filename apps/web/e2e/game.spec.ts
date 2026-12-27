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
    await dig(page, 2, 1);
    expect(await money(page)).toEqual([50, 50]);
    await dig(page, 2, 2);
    expect(await money(page)).toEqual([55, 50]);
    await dig(page, 3, 3);
    expect(await money(page)).toEqual([54, 51]);
    await dig(page, 4, 2);
    expect(await money(page)).toEqual([58, 52]);
  });

  await test.step('a tap on a hex that cannot be dug does nothing', async () => {
    const empty = page.locator('[data-cell="empty"]');
    const before = await empty.count();
    await page.locator('[data-hex]:not([data-dig])').last().tap();
    await page.locator('[data-cell="nugget"]').first().tap();
    await expect(empty).toHaveCount(before);
    expect(await money(page)).toEqual([58, 52]);
  });

  await test.step('Start over takes the whole turn back, and it can be played again', async () => {
    const market = await page.locator('.market').innerText();
    await page.locator('.market button').first().tap();
    await expect(page.locator('.market .sold')).toHaveCount(1);
    expect(await money(page)).toEqual([48, 52]);
    await turnButton(page, 'Start over').tap();
    expect(await money(page)).toEqual([50, 50]);
    expect(await page.locator('.market').innerText()).toBe(market);
    await expect(page.locator('[data-cell="empty"]')).toHaveCount(0);
    await expect(turnButton(page, 'Start over')).toBeDisabled();
    for (const [column, row] of [[2, 1], [2, 2], [3, 3], [4, 2]] as const) await dig(page, column, row);
    expect(await money(page)).toEqual([58, 52]);
    await turnButton(page, 'End turn').tap();
    await expect(page.getByRole('status')).toHaveText('Ben’s turn');
    await expect(page.locator('.market .price')).toHaveText(['9', '9', '9', '9', '9']);
  });

  await test.step('a reload brings the same game back', async () => {
    const market = await page.locator('.market').innerText();
    await page.reload();
    expect(await money(page)).toEqual([58, 52]);
    expect(await page.locator('.market').innerText()).toBe(market);
    await expect(page.locator('[data-cell="empty"]')).toHaveCount(6);
    await expect(page.locator('.card.on-turn .name')).toHaveText('Ben');
  });

  await test.step('a pass and New game both ask first', async () => {
    await turnButton(page, 'Pass').tap();
    await expect(page.getByRole('dialog')).toContainText('Ben has done nothing this turn, so ending it is a pass.');
    await button(page, 'Go back').tap();
    await button(page, 'Menu').tap();
    await button(page, 'New game').tap();
    await button(page, 'Keep playing').tap();
    expect(await money(page)).toEqual([58, 52]);
  });

  const done = { digs: 0, purchases: 0, passes: 0 };
  await test.step('they play on to the end', async () => {
    const result = page.getByRole('dialog').getByRole('heading', { name: /win/ });
    // Far more than a game of two takes, so that a game that never ends fails here.
    for (let taps = 0; taps < 1000 && !(await result.isVisible()); taps++) {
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

test('the board page is still there, one tap from New game', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('link', { name: 'The board page' }).tap();
  await expect(page).toHaveURL(/page=board/);
  await expect(page.locator('[data-hex]').first()).toBeVisible();
});
