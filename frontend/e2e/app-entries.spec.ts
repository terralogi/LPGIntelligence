import { test, expect } from '@playwright/test';

test('customer app entry opens the public onboarding preview', async ({
  page,
}) => {
  await page.goto('/customer');

  await expect(page).toHaveURL(/\/customer\/onboarding$/);
  await expect(
    page.getByRole('heading', { name: 'Customer catalogue' }),
  ).toBeVisible();
  await expect(
    page.getByText('Live customer app is not available yet'),
  ).toHaveCount(0);
  await expect(
    page.getByRole('heading', { name: 'Choose a brand' }),
  ).toBeVisible();
  const brandSection = page
    .locator('section')
    .filter({ has: page.getByRole('heading', { name: 'Choose a brand' }) });
  await expect(brandSection.getByRole('button').first()).toBeVisible();
  await expect(page.getByText(/KES 0 per refill/)).toHaveCount(0);
});

test('distributor app entry opens the public onboarding preview', async ({
  page,
}) => {
  await page.goto('/distributor');

  await expect(page).toHaveURL(/\/distributor\/onboarding$/);
  await expect(
    page.getByRole('heading', {
      name: 'Run every delivery route with confidence.',
    }),
  ).toBeVisible();
  await expect(
    page.getByText('Live distributor app is not available yet'),
  ).toHaveCount(0);

  await page.getByRole('button', { name: 'Get started' }).click();
  await expect(
    page.getByRole('heading', { name: 'Create your account' }),
  ).toBeVisible();
});

test('platform cards link app launches to onboarding', async ({ page }) => {
  await page.goto('/platforms');

  await expect(
    page.getByRole('link', { name: /Open customer app/ }).first(),
  ).toHaveAttribute('href', '/customer/onboarding');
  await expect(
    page.getByRole('link', { name: /Open distributor app/ }).first(),
  ).toHaveAttribute('href', '/distributor/onboarding');
});

test('distributor onboarding registers a real account and reaches pending', async ({
  page,
}) => {
  const stamp = Date.now();
  const email = `e2e.distributor.${stamp}@example.com`;

  await page.goto('/distributor/onboarding');
  await page.getByRole('button', { name: 'Get started' }).click();

  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByLabel('Phone number').fill('712345678');
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByLabel('Business name').fill('E2E Haulage');
  await page.getByLabel('Registration number').fill(`DREG-${stamp}`);
  await page.getByLabel('EPRA licence number').fill(`DLIC-${stamp}`);
  await page.getByLabel('Warehouse address').fill('Industrial Area');
  await page.getByLabel('City / town').fill('Nairobi');
  await page.getByLabel('County').fill('Nairobi');
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByLabel('Fleet size (vehicles)').fill('3');
  await page.getByLabel('Warehouse capacity (cylinders)').fill('600');
  await page.getByRole('checkbox', { name: /terms/i }).check();
  await page.getByRole('button', { name: 'Create distributor account' }).click();

  await page.waitForURL('**/distributor/pending');
  await expect(
    page.getByRole('heading', { name: 'Registration received' }),
  ).toBeVisible();
  await expect(page.getByText('pending approval')).toBeVisible();
});
