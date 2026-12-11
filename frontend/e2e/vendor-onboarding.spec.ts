import { test, expect } from '@playwright/test';

test.use({
  geolocation: { latitude: -1.2921, longitude: 36.8219 },
  permissions: ['geolocation'],
});

test('bare vendor entry sends signed-out visitors to onboarding', async ({
  page,
}) => {
  await page.goto('/vendor');
  await expect(page).toHaveURL(/\/vendor\/onboarding$/);
  await expect(
    page.getByRole('heading', { name: 'Sell more gas. Never run dry.' }),
  ).toBeVisible();
});

test('vendor onboarding is public in live mode', async ({ page }) => {
  await page.goto('/vendor/onboarding');

  await expect(
    page.getByRole('heading', { name: 'Sell more gas. Never run dry.' }),
  ).toBeVisible();
  await expect(page.getByText('Sign in to the vendor app')).toHaveCount(0);

  await page.getByRole('button', { name: 'Get started' }).click();
  await expect(
    page.getByRole('heading', { name: 'Create your account' }),
  ).toBeVisible();
});

test('vendor onboarding registers a real shop and signs in', async ({
  page,
}) => {
  const stamp = Date.now();
  const email = `e2e.vendor.${stamp}@example.com`;

  await page.goto('/vendor/onboarding');
  await page.getByRole('button', { name: 'Get started' }).click();

  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByLabel('Phone number').fill('712345678');
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByLabel('Shop name').fill('E2E Vendor Shop');
  await page.getByLabel('Owner name').fill('E2E Owner');
  await page
    .getByLabel('KRA PIN / registration number')
    .fill(`E2E-${stamp}`);
  await page.getByLabel('Physical address').fill('Market Road');
  await page.getByLabel('City / town').fill('Nairobi');
  await page.getByLabel('County').fill('Nairobi');
  await page.getByRole('button', { name: 'Capture current location' }).click();
  await expect(
    page.getByRole('button', { name: /-1\.29210, 36\.82190/ }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Continue' }).click();

  await expect(
    page.getByRole('heading', { name: 'Which brands do you sell?' }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Rubis Energy' }).click();
  await page.getByRole('checkbox', { name: /terms/i }).check();
  await page.getByRole('button', { name: 'Create vendor account' }).click();

  await page.waitForURL('**/vendor/home');
  await expect(page.getByRole('heading', { name: /Habari, E2E/ })).toBeVisible();
  await expect(page.getByText('E2E Vendor Shop')).toBeVisible();
});

test('vendor install guide is public in live mode', async ({ page }) => {
  await page.goto('/vendor/install');

  await expect(page.getByRole('heading', { name: 'Install app' })).toBeVisible();
  await expect(page.getByText('Sign in to the vendor app')).toHaveCount(0);
});
