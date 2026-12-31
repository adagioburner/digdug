import { type Browser, devices, expect, type Page, test } from '@playwright/test';

import { button, chooseTools, watched } from './hands.ts';

/** Two people with a phone each, on the site's own Worker: from registering to the start of a game. */

async function phone(browser: Browser, username: string): Promise<Page> {
  const context = await browser.newContext({ ...devices['Pixel 7'], viewport: { width: 360, height: 640 } });
  const page = await context.newPage();
  await watched(page);
  await page.goto('/?page=online');
  await page.getByText('Register', { exact: true }).first().tap();
  await page.getByLabel('Username').fill(username);
  await page.getByLabel('Password').fill('dig dig dig');
  await button(page, 'Register').tap();
  await expect(page.getByText(`Logged in as ${username}.`)).toBeVisible();
  return page;
}

const players = (page: Page, count: string) => page.getByRole('group', { name: 'Players' }).getByText(count, { exact: true });
const answer = (page: Page, words: string) => page.getByRole('dialog').getByRole('button', { name: words, exact: true });

test('two people set up a game and start it', async ({ browser }) => {
  test.setTimeout(120_000);
  const ann = await phone(browser, 'Ann_1');
  const ben = await phone(browser, 'Ben_1');

  await test.step('Ann makes a game, and Ben sees it in his list as she names it', async () => {
    await button(ann, 'New game').tap();
    await expect(ann.getByLabel('Name of the game')).toHaveValue('Ann_1’s game');
    await expect(button(ben, 'Ask to join: Ann_1’s game')).toBeVisible();
    await ann.getByLabel('Name of the game').fill('Deep down');
    await expect(button(ben, 'Ask to join: Deep down')).toBeVisible();
  });

  await test.step('Ben asks, is declined, asks again and is accepted', async () => {
    await button(ben, 'Ask to join: Deep down').tap();
    await button(ben, 'Ask to join').tap();
    await button(ann, 'Decline Ben_1').tap();
    await expect(ben.getByRole('alert')).toContainText('declined');
    await button(ben, 'Ask to join').tap();
    await button(ann, 'Accept Ben_1').tap();
    await expect(ben.getByRole('alert')).toContainText('Ann_1 accepted you');
  });

  await test.step('Ann changes the board after tools were chosen, and they are chosen again (Q66)', async () => {
    await chooseTools(ben, 1, ['clay', 'sand']);
    await expect(ann.getByLabel('Ben_1’s second tool: sand')).toBeVisible();
    await players(ann, '3').tap();
    await answer(ann, 'Change it').tap();
    await expect(ben.getByRole('alert')).toContainText('The board has changed');
    await expect(ben.locator('.seats .seat')).toHaveCount(3);
    await chooseTools(ben, 1, ['ice', 'sand']);
    await expect(ann.getByText('Choose your tools.')).toBeVisible();
    await expect(button(ann, 'Start')).toBeDisabled();
    await chooseTools(ann, 0, ['clay', 'clay']);
  });

  await test.step('a computer takes the free seat, and both see the same game begin', async () => {
    await button(ann, 'Start').tap();
    for (const page of [ann, ben]) await expect(page.getByText('Computer 1 is choosing its tools…')).toBeVisible();
    for (const page of [ann, ben]) await expect(page.getByText('The game has started')).toBeVisible({ timeout: 30_000 });
    const [hers, his] = await Promise.all([ann, ben].map((page) => page.locator('main').innerHTML()));
    expect(his).toBe(hers);
    await expect(ben.locator('.card').nth(1).locator('.tools li')).toHaveText(['ice', 'sand']);
    await ben.reload();
    await expect(ben.getByText('The game has started')).toBeVisible();
  });
});

test('a seat is freed, and "Play online" is turned off and on', async ({ browser }) => {
  const ann = await phone(browser, 'Ann_2');
  const ben = await phone(browser, 'Ben_2');
  await button(ann, 'New game').tap();
  await button(ben, 'Ask to join: Ann_2’s game').tap();
  await button(ben, 'Ask to join').tap();
  await button(ann, 'Accept Ben_2').tap();

  await test.step('Ann takes Ben out, who may ask again (Q65)', async () => {
    await button(ann, 'Take Ben_2 out of the game').tap();
    await answer(ann, 'Take out').tap();
    await expect(ben.getByRole('alert')).toContainText('took you out');
    await button(ben, 'Ask to join').tap();
    await expect(ann.getByRole('button', { name: 'Accept Ben_2' })).toBeVisible();
  });

  await test.step('turned off, the game is on her device and gone for Ben', async () => {
    await chooseTools(ann, 0, ['clay', 'ice']);
    await ann.getByRole('checkbox', { name: 'Play online' }).tap();
    await answer(ann, 'Stop').tap();
    await expect(ben.getByText('Ann_2 cancelled this game.')).toBeVisible();
    await expect(ann.getByText('players on one device')).toBeVisible();
    await expect(ann.getByLabel('Name of Ann_2')).toHaveValue('Ann_2');
    await expect(ann.getByText('Still to choose tools: Player 2.')).toBeVisible();
  });

  await test.step('turned on again, it is a new game with what was chosen', async () => {
    await ann.getByRole('checkbox', { name: 'Play online' }).tap();
    await expect(ann.getByLabel('Name of the game')).toBeVisible();
    await expect(ann.getByLabel('Ann_2’s second tool: ice')).toBeVisible();
    await button(ann, 'Your games').tap();
    await expect(button(ann, 'Open: Ann_2’s game')).toHaveCount(1);
    await button(ann, 'Log out').tap();
    await expect(ann.getByRole('link', { name: 'Play on one device' })).toBeVisible();
  });
});
