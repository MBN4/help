import { test, expect } from '@playwright/test';

test('homepage renders discovery blocks and Lahore food categories', async ({
  page,
}) => {
  await page.goto('/');

  await expect(page).toHaveTitle(/Biznes/);
  await expect(
    page.getByRole('heading', { name: /taste the best of lahore/i }),
  ).toBeVisible();

  await expect(
    page.getByRole('link', { name: 'Lahore' }).first(),
  ).toBeVisible();
  await expect(page.locator('a[href^="/business/"]').first()).toBeVisible();
});

test('a partial word completes to a dish and to matching places', async ({
  page,
}) => {
  await page.goto('/');
  const search = page.locator('.city-search input');
  await search.fill('bir');
  await expect(
    page.getByRole('option', { name: 'Biryani', exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole('option', { name: /DHA Biryani House/ }),
  ).toBeVisible();
  await page.getByRole('option', { name: 'Biryani', exact: true }).click();
  await expect(page).toHaveURL(/search\?q=Biryani/, { timeout: 30000 });
});

test('search suggestions can be chosen with the keyboard', async ({ page }) => {
  await page.goto('/');
  const search = page.locator('.city-search input');
  await search.fill('cafe');
  await expect(
    page.getByRole('option', { name: /Lahore Fort Cafe/i }),
  ).toBeVisible();
  // Dish/category completions come first; step down until the place itself is highlighted.
  const options = page.getByRole('option');
  const target = (await options.allInnerTexts()).findIndex((text) =>
    /Lahore Fort Cafe/i.test(text),
  );
  for (let i = 0; i <= target; i++) await search.press('ArrowDown');
  await search.press('Enter');
  await expect(page).toHaveURL(/business\/lahore-fort-cafe$/, {
    timeout: 30000,
  });
});
