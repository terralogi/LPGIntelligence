import { test, expect } from '@playwright/test';

import {
  PERSONAS,
  WORKSPACE_HEADINGS,
  persona,
  signInAsDemo,
  workspaceFor,
} from './personas';

for (const who of PERSONAS) {
  test(`${who.name} signs in and reaches an authorized workspace`, async ({
    page,
  }) => {
    await page.goto('/demo');
    await expect(
      page.getByRole('heading', {
        name: 'Explore the product with sample accounts',
      }),
    ).toBeVisible();

    await signInAsDemo(page, who);

    if (who.memberships.length === 1) {
      const role = who.memberships[0].role;
      const workspace = workspaceFor(role);

      await expect(page).toHaveURL(new RegExp(`${workspace.landing}$`));
      await expect(
        page.getByRole('heading', { name: WORKSPACE_HEADINGS[role] }),
      ).toBeVisible();
      await expect(
        page.getByText('Demo mode — Actions use sample data only'),
      ).toBeVisible();
      await expect(
        page.locator('header').getByText(who.name).first(),
      ).toBeVisible();
      return;
    }

    // Multi-membership personas land on the workspace chooser.
    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: 'Choose your workspace' }),
    ).toBeVisible();
    await expect(page.getByText(who.name).first()).toBeVisible();

    for (const membership of who.memberships) {
      const workspace = workspaceFor(membership.role);
      await expect(
        page
          .getByRole('link', { name: new RegExp(workspace.title) })
          .first(),
      ).toBeVisible();
    }
  });
}

for (const who of PERSONAS) {
  test(`${who.name} can sign out and loses workspace access`, async ({
    page,
  }) => {
    await signInAsDemo(page, who);

    const firstRole = who.memberships[0].role;
    const firstWorkspace = workspaceFor(firstRole);

    if (who.memberships.length > 1) {
      await expect(page).toHaveURL(/\/dashboard$/);
      await page
        .getByRole('link', { name: new RegExp(firstWorkspace.title) })
        .first()
        .click();
    }

    await expect(page).toHaveURL(
      new RegExp(`${firstWorkspace.landing}$`),
    );
    await expect(
      page.getByRole('heading', { name: WORKSPACE_HEADINGS[firstRole] }),
    ).toBeVisible();

    await page.getByRole('button', { name: 'Sign out' }).first().click();

    await expect(page).toHaveURL(/\/dashboard$/);
    await expect(
      page.getByRole('heading', { name: 'Sign in to your workspace' }),
    ).toBeVisible();

    // The httpOnly cookie is cleared, so a deep link falls back to the
    // role-specific sign-in screen.
    await page.goto(firstWorkspace.landing);
    await expect(page).toHaveURL(
      new RegExp(`/dashboard/signin/${firstRole}$`),
    );
    await expect(
      page.getByRole('heading', { name: /Sign in to your .* workspace/ }),
    ).toBeVisible();
  });
}

test('multi-workspace persona can open every authorized workspace', async ({
  page,
}) => {
  const peter = persona('u-peter');
  await signInAsDemo(page, peter);
  await expect(page).toHaveURL(/\/dashboard$/);

  for (const membership of peter.memberships) {
    const workspace = workspaceFor(membership.role);

    await page.goto('/dashboard');
    await page
      .getByRole('link', { name: new RegExp(workspace.title) })
      .first()
      .click();

    await expect(page).toHaveURL(new RegExp(`${workspace.landing}$`));
    await expect(
      page.getByRole('heading', {
        name: WORKSPACE_HEADINGS[membership.role],
      }),
    ).toBeVisible();
  }
});

test('multi-workspace persona sees a denied notice for an unheld role', async ({
  page,
}) => {
  const peter = persona('u-peter');
  await signInAsDemo(page, peter);
  await expect(page).toHaveURL(/\/dashboard$/);

  await page.goto('/dashboard/admin');
  await expect(page).toHaveURL(/\/dashboard\?denied=1$/);
  await expect(
    page
      .getByRole('alert')
      .filter({ hasText: 'You do not have access to that workspace' }),
  ).toBeVisible();
});

test('single-workspace persona is redirected to their own workspace', async ({
  page,
}) => {
  const amina = persona('u-amina');
  const workspace = workspaceFor('brand-manager');

  await signInAsDemo(page, amina);
  await expect(page).toHaveURL(new RegExp(`${workspace.landing}$`));

  await page.goto('/dashboard/admin');
  await expect(page).toHaveURL(new RegExp(`${workspace.landing}$`));
  await expect(
    page.getByRole('heading', { name: WORKSPACE_HEADINGS['brand-manager'] }),
  ).toBeVisible();
});
