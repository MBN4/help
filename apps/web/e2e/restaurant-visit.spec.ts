import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { requiredSetting } from './local-config';
import { prisma } from '../../../packages/database/src';

test('admin records a Lahore visit, adds a dish and publishes an unclaimed restaurant', async ({
  page,
  context,
}) => {
  test.setTimeout(150000);
  const api = process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1';
  const headers = { 'X-Requested-With': 'biznes-web' };
  const name = 'Desi Kitchen ' + randomUUID().slice(0, 8);
  const slug = name.toLowerCase().replaceAll(' ', '-');
  const login = await page.request.post(api + '/auth/login', {
    headers,
    data: {
      email: 'admin@biznes.pk',
      password: requiredSetting('SEED_ADMIN_PASSWORD'),
    },
  });
  expect(login.ok()).toBeTruthy();
  await context.grantPermissions(['geolocation']);
  await context.setGeolocation({ latitude: 31.52, longitude: 74.35 });
  await page.setViewportSize({ width: 390, height: 844 });
  try {
    await page.goto('/admin/businesses');
    await page.getByRole('link', { name: /Add restaurant/ }).click();
    await page.locator('#admin-business-name').fill(name, { timeout: 45000 });
    await page
      .locator('#admin-business-description')
      .fill('Desi food and fresh naan');
    for (const [label, option] of [
      ['Category', 'Restaurants'],
      ['Area', 'Gulberg'],
    ] as const) {
      await page
        .getByRole('combobox', { name: label, exact: true })
        .press('Enter');
      await page.getByRole('option', { name: option, exact: true }).click();
    }
    await page.getByLabel('Price range').selectOption('TWO');
    await page.locator('#admin-business-address').fill('Gulberg, Lahore');
    await page.getByRole('button', { name: 'Use my location' }).click();
    await expect(page.getByLabel('Latitude')).toHaveValue('31.520000');
    await page.getByRole('button', { name: 'Save draft and continue' }).click();
    await expect(page.getByText(/Private draft/)).toBeVisible({
      timeout: 45000,
    });
    expect((await page.request.get(api + '/businesses/' + slug)).status()).toBe(
      404,
    );
    const search = () =>
      page.request
        .get(api + '/businesses?q=' + encodeURIComponent(name))
        .then((r) => r.json());
    expect((await search()).data).toEqual([]);
    await page.getByText(/Menu and prices/).click();
    await page.locator('#service-name').fill('Beef nihari');
    await page.locator('#service-price').fill('750');
    await page.getByRole('button', { name: 'Add menu item' }).click();
    await expect(page.getByText('Beef nihari')).toBeVisible({ timeout: 20000 });
    await page.getByRole('button', { name: 'Publish restaurant' }).click();
    await expect(
      page.getByRole('link', { name: 'View public listing' }),
    ).toBeVisible({ timeout: 20000 });
    expect((await search()).data[0].slug).toBe(slug);
    const { data } = await (
      await page.request.get(api + '/businesses/' + slug)
    ).json();
    expect(data).toMatchObject({
      name,
      priceTier: 'TWO',
      location: { lat: 31.52, lng: 74.35 },
      area: { name: 'Gulberg' },
      services: [{ name: 'Beef nihari' }],
    });
  } finally {
    const row = await prisma.business.findUnique({ where: { slug } });
    if (row && row.name === name) {
      await page.request.delete(api + '/admin/businesses/' + row.id, {
        headers,
      });
      await prisma.moderationLog.deleteMany({ where: { targetId: row.id } });
      await prisma.business.delete({ where: { id: row.id } });
      expect(row.ownerId).toBeNull();
    }
  }
});
