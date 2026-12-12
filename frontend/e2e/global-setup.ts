import { request } from '@playwright/test';

import { cleanupE2eData } from './cleanup';

const backendGraphqlUrl =
  process.env.E2E_BACKEND_URL ??
  process.env.BACKEND_GRAPHQL_URL ??
  'http://127.0.0.1:8001/graphql/';

/**
 * Fail fast with an actionable message when the backend stack is missing or
 * DEMO_MODE is off, instead of letting every persona test time out. Also
 * removes any accounts left behind by an interrupted previous run.
 */
export default async function globalSetup() {
  const stale = await cleanupE2eData();
  if (stale > 0) {
    console.log(`Removed ${stale} stale e2e account(s) before the run.`);
  }

  const api = await request.newContext();

  try {
    const response = await api.post(backendGraphqlUrl, {
      data: { query: '{ demoAccounts { key } }' },
      timeout: 10_000,
    });
    if (!response.ok()) {
      throw new Error(`backend returned HTTP ${response.status()}`);
    }

    const payload = (await response.json()) as {
      data?: { demoAccounts?: { key?: string }[] };
      errors?: { message?: string }[];
    };
    if (payload.errors?.length) {
      throw new Error(payload.errors[0]?.message ?? 'GraphQL error');
    }

    const keys = (payload.data?.demoAccounts ?? [])
      .map((account) => account.key)
      .filter(Boolean);
    if (keys.length === 0) {
      throw new Error('demoAccounts is empty — set DEMO_MODE=True on Django');
    }
  } catch (error) {
    throw new Error(
      `E2E backend is not ready at ${backendGraphqlUrl}.\n` +
        'Start it with `docker compose up -d web` and ensure DEMO_MODE=True.\n' +
        String(error),
    );
  } finally {
    await api.dispose();
  }
}
