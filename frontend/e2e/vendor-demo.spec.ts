import { test, expect } from '@playwright/test';

test('vendor PWA demo preview works without an account', async ({ page }) => {
  await page.goto('/api/demo/enter?next=/vendor/home');
  await expect(page).toHaveURL(/\/vendor\/home$/);

  await expect(page.getByRole('heading', { name: /Habari,/ })).toBeVisible();
  await expect(
    page.getByText('Demo mode — Actions use sample data only'),
  ).toBeVisible();

  await page.getByRole('link', { name: 'Orders' }).first().click();
  await expect(page).toHaveURL(/\/vendor\/orders$/);
  await expect(page.getByRole('heading', { name: 'Orders' })).toBeVisible();

  await page.getByRole('link', { name: 'Inventory' }).first().click();
  await expect(page).toHaveURL(/\/vendor\/inventory$/);
  await expect(page.getByRole('heading', { name: 'Inventory' })).toBeVisible();
});
