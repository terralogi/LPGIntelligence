import { test, expect } from '@playwright/test';

test('an existing vendor signing in through the portal lands in the vendor app', async ({
  page,
  request,
}) => {
  const stamp = Date.now();
  const email = `e2e.portal.vendor.${stamp}@e2e.lpgintel.test`;

  await request.post('/api/graphql', {
    data: {
      query: `
        mutation RegisterVendor(
          $username: String!
          $password: String!
          $email: String
          $businessName: String!
          $phoneNumber: String!
          $ownerName: String
        ) {
          registerVendor(
            username: $username
            password: $password
            email: $email
            businessName: $businessName
            phoneNumber: $phoneNumber
            ownerName: $ownerName
            acceptTerms: true
          ) {
            ok
          }
        }
      `,
      variables: {
        username: email,
        password: 'securepass123',
        email,
        businessName: 'Portal Vendor Shop',
        phoneNumber: '+254712345678',
        ownerName: 'Portal Vendor',
      },
    },
  });

  await page.goto('/dashboard');
  await page.getByLabel('Username or email').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByRole('button', { name: 'Sign in to workspace' }).click();

  await page.waitForURL('**/vendor/home');
  await expect(
    page.getByRole('heading', { name: /Habari, Portal/ }),
  ).toBeVisible();
});
