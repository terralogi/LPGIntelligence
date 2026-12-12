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
});

test('distributor entry opens sign-in, with sign-up leading to onboarding', async ({
  page,
}) => {
  await page.goto('/distributor');

  await expect(page).toHaveURL(/\/distributor\/signin$/);
  await expect(
    page.getByRole('heading', {
      name: 'Sign in to your driver account',
    }),
  ).toBeVisible();
  await expect(
    page.getByRole('navigation', { name: 'Primary' }),
  ).toHaveCount(0);
  await expect(
    page.getByRole('link', { name: /Sign up \/ register as a driver/ }),
  ).toHaveAttribute('href', '/distributor/signup');

  await page
    .getByRole('link', { name: /Sign up \/ register as a driver/ })
    .click();
  await expect(page).toHaveURL(/\/distributor\/onboarding$/);
  await expect(
    page.getByRole('heading', {
      name: 'Move cylinders for your depot.',
    }),
  ).toBeVisible();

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
    page.getByRole('link', { name: /Open driver app/ }).first(),
  ).toHaveAttribute('href', '/distributor');
});

test('driver onboarding joins an approved depot and reaches pending', async ({
  page,
}) => {
  const stamp = Date.now();
  const email = `e2e.driver.${stamp}@e2e.lpgintel.test`;
  const depotRegistration = `DREG-${stamp}`;
  const vehiclePlate = `KDJ${String(stamp).slice(-3)}`;

  // Create and approve a depot with a vehicle using the demo admin account.
  await page.request.post('/api/auth/demo', {
    data: { accountKey: 'u-grace' },
  });
  const depotResponse = await page.request.post('/api/graphql', {
    data: {
      query: `
        mutation RegisterDepot(
          $username: String!
          $password: String!
          $email: String!
          $businessName: String!
          $registrationNumber: String!
          $licenseNumber: String!
          $phoneNumber: String!
          $warehouseAddress: String!
          $city: String!
          $county: String!
          $fleetSize: Int!
          $warehouseCapacity: Int!
        ) {
          registerDistributor(
            username: $username
            password: $password
            email: $email
            businessName: $businessName
            registrationNumber: $registrationNumber
            licenseNumber: $licenseNumber
            phoneNumber: $phoneNumber
            warehouseAddress: $warehouseAddress
            city: $city
            county: $county
            fleetSize: $fleetSize
            warehouseCapacity: $warehouseCapacity
            acceptTerms: true
          ) {
            ok
            distributor { id }
          }
        }
      `,
      variables: {
        username: `e2e.depot.${stamp}@e2e.lpgintel.test`,
        password: 'securepass123',
        email: `e2e.depot.${stamp}@e2e.lpgintel.test`,
        businessName: 'E2E Driver Depot',
        registrationNumber: depotRegistration,
        licenseNumber: `DLIC-${stamp}`,
        phoneNumber: '+254712345678',
        warehouseAddress: 'Industrial Area',
        city: 'Nairobi',
        county: 'Nairobi',
        fleetSize: 3,
        warehouseCapacity: 600,
      },
    },
  });
  const depotPayload = (await depotResponse.json()) as {
    data?: { registerDistributor?: { distributor?: { id: string } } };
    errors?: { message: string }[];
  };
  if (depotPayload.errors?.length) {
    throw new Error(depotPayload.errors[0].message);
  }
  const distributorId = depotPayload.data?.registerDistributor?.distributor?.id;
  if (!distributorId) throw new Error('Depot registration failed.');

  await page.request.post('/api/graphql', {
    data: {
      query: `
        mutation CreateVehicle(
          $distributorId: ID!
          $plate: String!
          $capacity: Int!
          $weight: Decimal!
        ) {
          createVehicle(
            distributorId: $distributorId
            plateNumber: $plate
            cylinderCapacity: $capacity
            weightCapacityKg: $weight
          ) {
            ok
          }
        }
      `,
      variables: {
        distributorId,
        plate: vehiclePlate,
        capacity: 100,
        weight: '1000.00',
      },
    },
  });
  await page.request.post('/api/graphql', {
    data: {
      query: `
        mutation ApproveDepot($id: ID!) {
          approveDistributor(distributorId: $id) {
            ok
          }
        }
      `,
      variables: { id: distributorId },
    },
  });

  await page.context().clearCookies();

  await page.goto('/distributor/onboarding');
  await page.getByRole('button', { name: 'Get started' }).click();

  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByLabel('Phone number').fill('712345678');
  await page.getByRole('button', { name: 'Continue' }).click();

  await page.getByLabel('Full name').fill('E2E Driver');
  await page.getByLabel('Driving licence number').fill(`DL-${stamp}`);
  await page.getByRole('checkbox', { name: /terms/i }).check();
  await page.getByRole('button', { name: 'Create driver account' }).click();

  await page.waitForURL('**/distributor/profile');
  await expect(
    page.getByRole('heading', { name: 'Driver profile' }),
  ).toBeVisible();
  await page.getByLabel('Depot registration number').fill(depotRegistration);
  await page.getByRole('button', { name: 'Link depot' }).click();
  await expect(page.getByText('Depot linked.')).toBeVisible();

  await page.goto('/distributor/pending');
  await expect(
    page.getByRole('heading', { name: 'Driver registration received' }),
  ).toBeVisible();
  await expect(page.getByText('pending approval')).toBeVisible();

  // A registered driver never sees onboarding again.
  await page.goto('/distributor/onboarding');
  await expect(page).toHaveURL(/\/distributor\/pending$/);
  await page.goto('/distributor');
  await expect(page).toHaveURL(/\/distributor\/pending$/);
  await page.goto('/dashboard');
  await expect(page).toHaveURL(/\/distributor\/pending$/);

  // Signing back in through the driver route returns to the pending screen.
  await page.request.post('/api/auth/logout');
  await page.goto('/distributor/signin');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/distributor/pending');
  await expect(
    page.getByRole('heading', { name: 'Driver registration received' }),
  ).toBeVisible();

  // Approve the driver as the platform admin and open the live driver app.
  await page.request.post('/api/auth/demo', {
    data: { accountKey: 'u-grace' },
  });
  const depots = await page.request.post('/api/graphql', {
    data: {
      query: `
        query Depots {
          allDistributors {
            drivers { id licenceNumber }
          }
        }
      `,
    },
  });
  const depotsPayload = (await depots.json()) as {
    data?: {
      allDistributors?: {
        drivers?: { id: string; licenceNumber: string }[];
      }[];
    };
  };
  const driverRow = (depotsPayload.data?.allDistributors ?? [])
    .flatMap((depot) => depot.drivers ?? [])
    .find((row) => row.licenceNumber === `DL-${stamp}`);
  if (!driverRow) throw new Error('Registered driver not found.');

  await page.request.post('/api/graphql', {
    data: {
      query: `
        mutation ApproveDriver($id: ID!) {
          approveDriver(driverId: $id) { ok }
        }
      `,
      variables: { id: driverRow.id },
    },
  });

  await page.context().clearCookies();
  await page.goto('/distributor/signin');
  await page.getByLabel('Email address').fill(email);
  await page.getByLabel('Password').fill('securepass123');
  await page.getByRole('button', { name: 'Sign in', exact: true }).click();
  await page.waitForURL('**/distributor/routes');
  await expect(
    page.getByRole('heading', { name: "Today's trips" }),
  ).toBeVisible();

  await page.goto('/distributor/orders');
  await expect(
    page.getByRole('heading', { name: 'Cylinder movements' }),
  ).toBeVisible();
  await expect(page.getByText('Record a movement')).toBeVisible();

  await page.goto('/distributor/inventory');
  await expect(page.getByRole('heading', { name: 'Depot stock' })).toBeVisible();

  await page.goto('/distributor/profile');
  await expect(
    page.getByRole('heading', { name: 'Driver profile' }),
  ).toBeVisible();
  await expect(page.getByText('E2E Driver').first()).toBeVisible();
});
