import { requiredSetting } from './local-config';
import { test, expect } from '@playwright/test';

test('customer can switch accounts to access the admin dashboard', async ({
  page,
}) => {
  test.setTimeout(120000);
  const login = async (email: string) => {
    await page.getByLabel('Email', { exact: true }).fill(email);
    await page
      .getByLabel('Password', { exact: true })
      .fill(
        requiredSetting(
          email.startsWith('admin@')
            ? 'SEED_ADMIN_PASSWORD'
            : 'SEED_CUSTOMER_PASSWORD',
        ),
      );
    await page.getByRole('button', { name: 'Log in', exact: true }).click();
  };
  await page.goto('/login');
  await login('customer@biznes.pk');
  await page.waitForURL('/');
  await page.goto('/admin');
  await page.waitForURL(/login\?returnTo=%2Fadmin/);
  await expect(page.getByText(/signed in as customer@biznes.pk/)).toBeVisible({
    timeout: 15000,
  });
  await login('customer@biznes.pk');
  await expect(
    page.getByRole('alert').filter({ hasText: /doesn’t have access/ }),
  ).toBeVisible({ timeout: 10000 });
  await login('admin@biznes.pk');
  await page.waitForURL('/admin');
  await expect(
    page.getByRole('heading', { name: 'Admin dashboard' }),
  ).toBeVisible({ timeout: 20000 });
});
