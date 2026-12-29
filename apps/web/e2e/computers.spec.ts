import { expect, type Locator, type Page, test } from '@playwright/test';

import { button, chooseTools, playOn, turnButton, watched } from './hands.ts';

/** Games with computers on the built pages, with a second for each of their turns. */

test.beforeEach(({ page }) => watched(page));

const seat = (page: Page, place: number): Locator => page.locator('.seat').nth(place);

async function makeComputer(page: Page, place: number, name: string): Promise<void> {
  await seat(page, place).getByText('Computer', { exact: true }).tap();
  await seat(page, place).getByPlaceholder('Player').fill(name);
  await page.getByLabel(`Thinking time of ${name}, in seconds`).fill('1');
}

const result = (page: Page): Locator => page.getByRole('dialog').getByRole('heading', { name: /win/ });

test('a person plays a computer to the end, on one phone', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/');
  await page.getByLabel('Board', { exact: true }).fill('digdug');

  await test.step('New game has a thinking time for a computer, and waits for one it can keep to', async () => {
    await page.getByLabel('Name of Player 1').fill('Ann');
    await chooseTools(page, 0, ['clay', 'sand']);
    await expect(button(page, 'Start')).toBeDisabled();
    await makeComputer(page, 1, 'Robbie');
    await expect(button(page, 'Start')).toBeEnabled();
    await page.getByLabel('Thinking time of Robbie, in seconds').fill('61');
    await expect(button(page, 'Start')).toBeDisabled();
    await page.getByLabel('Thinking time of Robbie, in seconds').fill('1');
  });

  await test.step('the computer chooses its tools once the game starts, and until then Back goes back', async () => {
    await button(page, 'Start').tap();
    await expect(page.getByText('Robbie is choosing its tools…')).toBeVisible();
    await button(page, 'Back').tap();
    await expect(page.getByLabel('Name of Robbie')).toHaveValue('Robbie');
    await button(page, 'Start').tap();
    await expect(turnButton(page, 'Pass')).toBeVisible();
    await expect(page.locator('.card').nth(1).locator('.tools li')).toHaveCount(2);
  });

  await test.step('while it is on turn there is nothing to tap but the Menu', async () => {
    await playOn(page);
    if (await turnButton(page, 'End turn').isVisible()) await turnButton(page, 'End turn').tap();
    await expect(page.locator('.turn-bar').first()).toHaveText('Robbie is thinking…');
    await expect(page.locator('.turn-bar button')).toHaveCount(0);
    await expect(page.locator('[data-dig]')).toHaveCount(0);
    await expect(page.locator('.market button:enabled')).toHaveCount(0);
    await button(page, 'Menu').tap();
    await button(page, 'Back to the game').tap();
  });

  await test.step('they play on to the end', async () => {
    const anns = page.locator('.turn-bar').first().getByRole('button', { name: /^(End turn|Pass)$/ });
    const heights = new Set<number>();
    // Far more than a game of two takes, so that a game that never ends fails here.
    for (let taps = 0; taps < 1000; taps++) {
      await expect(anns.or(result(page)).first()).toBeVisible({ timeout: 20_000 });
      if (await result(page).isVisible()) break;
      heights.add(await page.locator('.play-board').evaluate((board) => (board as HTMLElement).offsetTop));
      await playOn(page);
    }
    await expect(result(page)).toBeVisible();
    expect([...heights]).toHaveLength(1);
  });

  await test.step('the next New game has the same computer', async () => {
    await page.getByRole('dialog').getByRole('button', { name: 'New game' }).tap();
    await expect(page.getByLabel('Thinking time of Robbie, in seconds')).toHaveValue('1');
    await expect(page.getByText('Still to choose tools: Ann.')).toBeVisible();
  });
});

test('computers play each other to the end with nobody touching the page, a reload on the way included', async ({ page }) => {
  test.setTimeout(240_000);
  await page.goto('/');
  await page.getByLabel('Board', { exact: true }).fill('digdug');
  await page.getByText('3', { exact: true }).tap();
  for (const [place, name] of ['Rob', 'Bob', 'Mob'].entries()) await makeComputer(page, place, name);
  await button(page, 'Start').tap();
  for (const name of ['Rob', 'Bob', 'Mob']) await expect(page.getByText(`${name} is choosing its tools…`)).toBeVisible();
  await expect(page.getByText('Rob is thinking…').first()).toBeVisible();
  await expect(page.getByText('Bob is thinking…').first()).toBeVisible({ timeout: 20_000 });

  // A second is not the same thought on every machine, so neither is the game. Once in a while they all pass before
  // anyone has dug, and share it. That is a whole game too, with nothing in it to reload.
  const round = page.getByText(/^Round [3-9]$/);
  await expect(round.or(result(page)).first()).toBeVisible({ timeout: 90_000 });
  if (!(await result(page).isVisible())) {
    const cleared = await page.locator('[data-cell="empty"]').count();
    await page.reload();
    await expect(round).toBeVisible();
    // What was dug in turns that are over is still gone. Only the turn being played is started over.
    expect(await page.locator('[data-cell="empty"]').count()).toBeGreaterThan(cleared / 2);
  }
  await expect(result(page)).toBeVisible({ timeout: 180_000 });
});
