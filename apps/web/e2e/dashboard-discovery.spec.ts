import { requiredSetting } from './local-config';
import { test, expect, type Page } from '@playwright/test';

async function signIn(page: Page, role: 'customer' | 'admin') {
  const response = await page.request.post(
    `${process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1'}/auth/login`,
    {
      headers: { 'X-Requested-With': 'biznes-web' },
      data: {
        email: `${role}@biznes.pk`,
        password: requiredSetting('SEED_' + role.toUpperCase() + '_PASSWORD'),
      },
    },
  );
  expect(response.ok()).toBeTruthy();
}
test('dashboard switches between area and rating charts', async ({ page }) => {
  test.setTimeout(90000);
  await signIn(page, 'admin');
  await page.goto('/admin');
  await expect(
    page.getByRole('heading', { name: 'Published businesses by area' }),
  ).toBeVisible({ timeout: 20000 });
  await page.getByRole('button', { name: 'Star ratings' }).click();
  // Whole stars always show; half-star rows appear only when such reviews exist.
  const rows = page.locator('.bar-chart .chart-row');
  await expect(rows.first()).toBeVisible();
  expect(await rows.count()).toBeGreaterThanOrEqual(5);
  expect(await rows.count()).toBeLessThanOrEqual(10);
  await page.getByRole('button', { name: 'Top areas' }).click();
  await expect(page.locator('.bar-chart a').first()).toHaveAttribute(
    'href',
    /^\/search\?area=/,
  );
});
test('a daily pick can be saved and removed and the preference follows the user home', async ({
  page,
}) => {
  test.setTimeout(90000);
  await signIn(page, 'customer');
  await page.goto('/account');
  const count = page.locator(
    '.profile-overview a[href="/account/favorites"] strong',
  );
  await expect(count).toHaveText(/^\d+$/, { timeout: 20000 });
  const original = Number(await count.innerText());
  const pick = page.locator('.daily-pick');
  await pick.getByRole('button', { name: 'Cafés' }).click();
  const save = pick.locator('.pick-stage button[aria-pressed]');
  await expect(save).toBeEnabled({ timeout: 15000 });
  const saved = (await save.getAttribute('aria-pressed')) === 'true';
  await save.click();
  try {
    await expect(count).toHaveText(String(original + (saved ? -1 : 1)), {
      timeout: 10000,
    });
  } finally {
    await expect(save).toBeEnabled();
    if (((await save.getAttribute('aria-pressed')) === 'true') !== saved)
      await save.click();
  }
  await expect(count).toHaveText(String(original), { timeout: 10000 });
  await page.goto('/');
  await expect(pick.getByRole('button', { name: 'Cafés' })).toHaveAttribute(
    'aria-pressed',
    'true',
    { timeout: 15000 },
  );
});
