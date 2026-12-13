import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { installWallet } from './testWallet.ts';

const ask = async (page: Page, question: string) => {
  await page.locator('.chat textarea, .chat input[type="text"]').first().fill(question);
  await page.keyboard.press('Enter');
};

const fill = { calls: [{ name: 'set_cart_item', arguments: { productId: 'house', quantity: 2 } }] };
const order = { calls: [{ name: 'place_order', arguments: { expectedTotalCents: 2850 } }] };

test('the cart changes without a card, and money moves only after Approve', async ({ page }) => {
  const problems: string[] = [];
  page.on('console', (message) => message.type() === 'error' && problems.push(message.text()));
  page.on('pageerror', (error) => problems.push(error.message));
  await installWallet(page, [fill, order, { text: 'Order placed.' }]);
  await page.goto('/');
  await ask(page, 'Two bags of House Espresso and check out');

  const card = page.locator('.aic-approval[data-state="pending"]');
  await expect(card).toContainText('2 × House Espresso');
  await expect(card).toContainText('You pay $28.50');
  await expect(page.getByTestId('orders')).toContainText('None yet');

  await card.getByRole('button', { name: 'Approve', exact: true }).click();
  await expect(page.locator('.aic-answer').last()).toContainText('Order placed.');
  await expect(page.getByTestId('orders')).toContainText('#1001 · $28.50');
  await expect(page.getByTestId('cart')).toContainText('Empty.');
  await expect(page.getByTestId('activity')).toContainText('place_order');
  expect(problems).toEqual([]);
});

test('a declined order buys nothing and keeps the cart', async ({ page }) => {
  await installWallet(page, [fill, order, { text: 'I did not place it.' }]);
  await page.goto('/');
  await ask(page, 'Two bags of House Espresso and check out');
  await page.locator('.aic-approval[data-state="pending"]').getByRole('button', { name: 'Decline' }).click();
  await expect(page.locator('.aic-answer').last()).toContainText('I did not place it.');
  await expect(page.getByTestId('orders')).toContainText('None yet');
  await expect(page.getByTestId('cart')).toContainText('2 × House Espresso');
});

test('search results are drawn as cards from the catalog', async ({ page }) => {
  await installWallet(page, [
    { calls: [{ name: 'search_products', arguments: { brew: 'filter', maxPriceCents: 2200 } }] },
    { text: 'Here are three.' },
  ]);
  await page.goto('/');
  await ask(page, 'Something for pour over');
  await expect(page.locator('.chat .card').first()).toContainText('Attikan Estate');
  await page.locator('.chat .card').first().getByRole('button', { name: 'Add to cart' }).click();
  await expect(page.getByTestId('cart')).toContainText('1 × Attikan Estate');
});

test('the gift finder reads the AI SDK answer and drops an invented pick', async ({ page }) => {
  const picks = [{ productId: 'monsoon', why: 'Dark and chocolatey.' }, { productId: 'ghost', why: 'Invented.' }];
  await installWallet(page, [{ text: JSON.stringify({ picks }) }]);
  await page.goto('/gift');
  await page.getByLabel('About them').fill('Loves dark chocolate');
  await page.getByRole('button', { name: 'Find a gift' }).click();
  await expect(page.locator('.card')).toHaveCount(1);
  await expect(page.locator('.card')).toContainText('Monsooned Malabar');
});

test('a phone screen has no sideways scroll', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
});
