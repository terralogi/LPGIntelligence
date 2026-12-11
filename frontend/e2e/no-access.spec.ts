import { test, expect } from '@playwright/test';

const USERNAME = 'e2e.noaccess';
const PASSWORD = 'testpass123';

test('a signed-in user without a role gets a clear no-access state', async ({
  page,
  request,
}) => {
  // registerVendor creates a real account + vendor profile but no membership.
  // Reuse the same account across runs; ignore the duplicate-username error.
  await request
    .post('/api/graphql', {
      data: {
        query: `
          mutation RegisterVendor(
            $username: String!
            $password: String!
            $businessName: String!
            $phoneNumber: String!
          ) {
            registerVendor(
              username: $username
              password: $password
              businessName: $businessName
              phoneNumber: $phoneNumber
              acceptTerms: true
            ) {
              ok
            }
          }
        `,
        variables: {
          username: USERNAME,
          password: PASSWORD,
          businessName: 'E2E No Role Shop',
          phoneNumber: '+254712345678',
        },
      },
    })
    .catch(() => undefined);

  await page.goto('/dashboard');
  await page.getByLabel('Username or email').fill(USERNAME);
  await page.getByLabel('Password').fill(PASSWORD);
  await page.getByRole('button', { name: 'Sign in to workspace' }).click();

  await expect(page).toHaveURL(/\/dashboard$/);
  await expect(
    page.getByRole('heading', { name: 'Your account needs workspace access' }),
  ).toBeVisible();
  await expect(
    page.getByText('No role or workspace assigned yet'),
  ).toBeVisible();
  await expect(page.getByRole('button', { name: 'Sign out' })).toBeVisible();
  await expect(
    page.getByRole('link', { name: 'Back to home' }),
  ).toBeVisible();
  await expect(
    page.getByRole('heading', { name: 'Choose your workspace' }),
  ).toHaveCount(0);
});
