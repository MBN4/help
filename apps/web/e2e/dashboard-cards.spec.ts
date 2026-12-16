import { requiredSetting } from './local-config';
import { test, expect, type Page } from '@playwright/test';

async function signIn(page: Page, role: 'customer' | 'owner' | 'admin') {
  const response = await page.request.post(
    (process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1') + '/auth/login',
    {
      headers: { 'X-Requested-With': 'biznes-web' },
      data: {
        email: role + '@biznes.pk',
        password: requiredSetting('SEED_' + role.toUpperCase() + '_PASSWORD'),
      },
    },
  );
  expect(response.ok()).toBeTruthy();
}
test('customer cards open the matching account sections', async ({ page }) => {
  test.setTimeout(150000);
  await signIn(page, 'customer');
  for (const path of ['favorites', 'reviews', 'photos']) {
    await page.goto('/account');
    await page
      .locator('.profile-overview a[href="/account/' + path + '"]')
      .click({ timeout: 30000 });
    await expect(page).toHaveURL(new RegExp('/account/' + path + '$'), {
      timeout: 30000,
    });
    await expect(page.locator('.workspace h1')).toBeVisible({ timeout: 20000 });
  }
});
for (const role of ['owner', 'admin'] as const) {
  test(
    role + ' analytics show real counts and interactive charts',
    async ({ page }) => {
      test.setTimeout(120000);
      await signIn(page, role);
      await page.setViewportSize({ width: 390, height: 844 });
      await page.goto(role === 'owner' ? '/account' : '/admin');
      const plots = page.getByRole('region', { name: 'Review analytics' });
      await expect(plots).toBeVisible({ timeout: 40000 });
      await expect(page.locator('.profile-overview')).toHaveCount(0);
      await expect(plots.locator('.plot-bar')).toHaveCount(10);
      await plots.getByRole('button', { name: '30 days' }).click();
      await expect(plots.getByRole('slider')).toHaveAttribute('max', '29');
      await plots.getByRole('button', { name: /^4.5 stars/ }).click();
      await expect(plots.getByText('rated 4.5 / 5')).toBeVisible();
      await expect
        .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
        .toBe(390);
      if (role === 'owner') {
        await expect(page).toHaveURL(/account\/businesses$/);
        for (const [i, title] of [
          'Published',
          'Highest rated',
          'Most reviewed',
          'Awaiting reply',
        ].entries()) {
          await page.locator('button.metric').nth(i).click();
          await expect(page.locator('#listings h2')).toContainText(title);
          await expect(page.locator('#listings')).toBeInViewport();
        }
      }
    },
  );
}
