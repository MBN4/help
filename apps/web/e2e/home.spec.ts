import { test, expect } from '@playwright/test';

test('homepage renders discovery blocks and popular cities/categories', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Biznes/);
  await expect(
    page.getByRole('heading', { name: /discover your local favourites/i }),
  ).toBeVisible();

  await expect(
    page.getByRole('link', { name: 'Lahore' }).first(),
  ).toBeVisible();
  await expect(page.locator('a[href^="/business/"]').first()).toBeVisible();
});

test('search suggestions can be chosen with the keyboard', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('.city-search input');
  await search.fill('cafe');
  await expect(
    page.getByRole('option', { name: /Lahore Fort Cafe/i }),
  ).toBeVisible();
  await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/business\/lahore-fort-cafe$/, {
    timeout: 30000,
  });
});
