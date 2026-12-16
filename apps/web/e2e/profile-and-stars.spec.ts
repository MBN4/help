import './local-config';
import { randomUUID } from 'node:crypto';
import { test, expect } from '@playwright/test';
import { prisma } from '../../../packages/database/src';

test('customer can edit a profile, upload a photo and save half-star ratings', async ({
  page,
}) => {
  test.setTimeout(180000);
  const api = process.env.E2E_API_URL ?? 'http://localhost:4000/api/v1';
  const email = randomUUID() + '@example.test';
  const signup = await page.request.post(api + '/auth/register', {
    headers: { 'X-Requested-With': 'biznes-web' },
    data: { email, name: 'Food Tester', password: randomUUID() + 'Z!2' },
  });
  expect(signup.ok()).toBeTruthy();
  const account = await prisma.user.update({
    where: { email },
    data: { emailVerifiedAt: new Date() },
  });
  try {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/account');
    await page
      .locator('.profile-overview')
      .getByRole('link', { name: 'Edit profile' })
      .click({ timeout: 30000 });
    await page.locator('#name').fill('Lahore Tester');
    await page.locator('#bio').fill('I love nihari');
    await page.locator('#phone').fill('03005559991');
    await page
      .locator('input[type=file]')
      .setInputFiles('public/food/chai.webp');
    await expect(page.getByAltText('Profile preview')).toBeVisible();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.locator('.profile-overview')).toContainText(
      'I love nihari',
      { timeout: 20000 },
    );
    await page.reload();
    await expect(page.locator('.profile-overview')).toContainText('Lahore', {
      timeout: 15000,
    });
    await expect
      .poll(() =>
        page
          .getByAltText('Profile photo')
          .evaluate((image: HTMLImageElement) => image.naturalWidth),
      )
      .toBeGreaterThan(0);
    const profile = (
      await (
        await page.request.get(api + '/users/' + account.id + '/public-profile')
      ).json()
    ).data;
    expect(profile).not.toHaveProperty('phone');
    expect(profile.name).toBe('Lahore Tester');
    await page.goto('/account/edit');
    await expect(page.locator('#phone')).toHaveValue('+923005559991', {
      timeout: 15000,
    });
    await page.getByRole('button', { name: 'Remove photo' }).click();
    await page.getByRole('button', { name: 'Save changes' }).click();
    await expect(page.locator('.profile-overview')).toBeVisible({
      timeout: 15000,
    });
    expect(
      (await prisma.user.findUniqueOrThrow({ where: { email } })).avatarUrl,
    ).toBeNull();
    await page.goto('/business/fort-road-karahi');
    const group = page.getByRole('radiogroup').first();
    const half = group.getByRole('radio', { name: '4.5 stars', exact: true });
    await half.hover({ timeout: 30000 });
    await expect(group.locator('..')).toContainText('4.5');
    await half.click();
    await half.press('ArrowRight');
    await expect(
      group.getByRole('radio', { name: '5 stars', exact: true }),
    ).toBeChecked();
    await page.keyboard.press('ArrowLeft');
    await expect(half).toBeChecked();
    await page
      .getByRole('radiogroup')
      .nth(1)
      .getByRole('radio', { name: '3.5 stars', exact: true })
      .click();
    await page
      .locator('#review-body')
      .fill('The fresh naan and karahi were delicious.');
    await page.getByRole('button', { name: 'Post review' }).click();
    await expect(
      page.getByRole('button', { name: 'Update review' }),
    ).toBeVisible({ timeout: 20000 });
    await expect(
      page
        .getByRole('list', { name: 'Rating breakdown' })
        .getByText('4.5 stars'),
    ).toBeVisible({ timeout: 20000 });
    await page.reload();
    await expect(half).toBeChecked({ timeout: 20000 });
    const review = await prisma.review.findFirstOrThrow({
      where: { userId: account.id },
    });
    expect(review.rating).toBe(4.5);
    expect(Object.values(review.subRatings as object)).toContain(3.5);
  } finally {
    await prisma.user.delete({ where: { id: account.id } });
  }
});
