import { requiredSetting } from './local-config';
import { test, expect } from '@playwright/test';

test('owner can find a listing and jump to its review and hours editors', async ({
  page,
}) => {
  test.setTimeout(120000);
  const response = await page.request.post(
    `${process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1'}/auth/login`,
    {
      headers: { 'X-Requested-With': 'biznes-web' },
      data: {
        email: 'owner@biznes.pk',
        password: requiredSetting('SEED_OWNER_PASSWORD'),
      },
    },
  );
  expect(response.ok()).toBeTruthy();
  await page.goto('/account/businesses');
  await expect(page.locator('header').first()).toContainText('Biznes');
  const search = page.getByLabel('Search your listings');
  await search.waitFor({ timeout: 40000 });
  await page.setViewportSize({ width: 1440, height: 1000 });
  await expect(page.locator('.owner-listing').first()).toBeVisible();
  await search.fill('Lahore Fort Cafe');
  const card = page.locator('.owner-listing');
  await expect(card).toHaveCount(1);
  await page.setViewportSize({ width: 390, height: 900 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBe(390);
  await card.locator('a[href$="#reviews"]').click();
  await expect(page.locator('#reviews')).toBeInViewport({ timeout: 30000 });
  await page
    .getByRole('navigation', { name: 'Listing sections' })
    .getByText('Hours')
    .click();
  await expect(page.locator('#hours')).toBeInViewport({ timeout: 10000 });
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Lahore Fort Cafe',
  );
});
