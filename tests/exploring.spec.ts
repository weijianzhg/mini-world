import { expect, test, type Page } from '@playwright/test';

async function ready(page: Page) {
  await page.goto('/');
  await page.waitForFunction(() => window.__miniWorld?.getState().ready);
}
const snapshot = (page: Page) =>
  page.evaluate(() => window.__miniWorld.getState());

test('tap the floating star, keep the find across reload, then clear it', async ({
  page,
}) => {
  await ready(page);
  const token = (await snapshot(page)).collectibles[0];
  await page.mouse.click(token.screen.x, token.screen.y);
  await expect
    .poll(async () => (await snapshot(page)).collectibles[0].found)
    .toBe(true);
  await page.reload();
  await page.waitForFunction(() => window.__miniWorld?.getState().ready);
  expect((await snapshot(page)).stars).toEqual(1);
  await page.getByRole('button', { name: 'How to play' }).click();
  await page.getByRole('button', { name: 'Reset shapes' }).click();
  await page.getByRole('button', { name: 'Clear shapes' }).click();
  await expect(page.getByRole('dialog')).toBeHidden();
  expect((await snapshot(page)).stars).toEqual(0);
  await ready(page);
  expect((await snapshot(page)).stars).toEqual(0);
});
test('optional guide walks to a shape and evening leaves progress alone', async ({
  page,
}) => {
  await ready(page);
  await page.getByRole('button', { name: 'Find a shape' }).click();
  await expect.poll(async () => (await snapshot(page)).stars).toBe(1);
  await page.getByRole('button', { name: 'Switch to evening' }).click();
  await expect(page.locator('.game-shell')).toHaveClass(/dusk/);
  await page.getByRole('button', { name: 'Switch to daylight' }).click();
  expect((await snapshot(page)).stars).toEqual(1);
});
test('indoors camera follows the floor and restores outdoor zoom on exit', async ({
  page,
}) => {
  await ready(page);
  await page.getByRole('button', { name: 'Zoom in' }).click();
  const initial = await snapshot(page);
  await page.evaluate(() => window.__miniWorld.enterHouse('tall-house'));
  await expect
    .poll(async () => (await snapshot(page)).insideHouse, { timeout: 12000 })
    .toBe('tall-house');
  expect((await snapshot(page)).zoom).toBeGreaterThan(initial.zoom);
  await page.getByRole('button', { name: 'Come outside' }).click();
  await expect.poll(async () => (await snapshot(page)).zoom).toBe(initial.zoom);
});
