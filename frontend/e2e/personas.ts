import type { Page } from '@playwright/test';

import { WORKSPACES, type Role } from '../src/lib/workspaces';

export const WORKSPACE_HEADINGS: Record<Role, string> = {
  'brand-manager': 'Brand Manager',
  'distributor-manager': 'Distributor Manager',
  'plant-operator': 'Plant Operator',
  'epra-regulator': 'EPRA Regulator',
  admin: 'Admin Panel',
};

export type PersonaMembership = {
  role: Role;
  organization: string;
};

export type Persona = {
  key: string;
  name: string;
  firstName: string;
  email: string;
  memberships: PersonaMembership[];
};

/**
 * Mirrors backend/core/demo_accounts.json. Kept explicit so the browser suite
 * also documents the expected landing/heading for each persona.
 */
export const PERSONAS: Persona[] = [
  {
    key: 'u-amina',
    name: 'Amina Mwangi',
    firstName: 'Amina',
    email: 'amina@demo.lpgintel.test',
    memberships: [{ role: 'brand-manager', organization: 'Rubis Energy' }],
  },
  {
    key: 'u-samuel',
    name: 'Samuel Mwangi',
    firstName: 'Samuel',
    email: 'samuel@demo.lpgintel.test',
    memberships: [
      { role: 'distributor-manager', organization: 'Nairobi Central Depot' },
    ],
  },
  {
    key: 'u-aisha',
    name: 'Aisha Noor',
    firstName: 'Aisha',
    email: 'aisha@demo.lpgintel.test',
    memberships: [
      { role: 'plant-operator', organization: 'Nairobi Filling Plant' },
    ],
  },
  {
    key: 'u-daniel',
    name: 'Daniel Kiptoo',
    firstName: 'Daniel',
    email: 'daniel@demo.lpgintel.test',
    memberships: [{ role: 'epra-regulator', organization: 'EPRA' }],
  },
  {
    key: 'u-grace',
    name: 'Grace Njeri',
    firstName: 'Grace',
    email: 'grace@demo.lpgintel.test',
    memberships: [{ role: 'admin', organization: 'LPGINTELLIGENCE' }],
  },
  {
    key: 'u-peter',
    name: 'Peter Otieno',
    firstName: 'Peter',
    email: 'peter@demo.lpgintel.test',
    memberships: [
      { role: 'brand-manager', organization: 'Rubis Energy' },
      { role: 'distributor-manager', organization: 'Nairobi Central Depot' },
    ],
  },
];

export function persona(key: string): Persona {
  const found = PERSONAS.find((item) => item.key === key);
  if (!found) throw new Error(`Unknown persona: ${key}`);
  return found;
}

export async function signInAsDemo(page: Page, who: Persona) {
  await page.goto('/demo');
  await page
    .getByRole('button', { name: `Continue as ${who.firstName}` })
    .click();
}

export function workspaceFor(role: Role) {
  return WORKSPACES[role];
}
