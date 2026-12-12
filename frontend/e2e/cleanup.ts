import { request } from '@playwright/test';

const backendGraphqlUrl =
  process.env.E2E_BACKEND_URL ??
  process.env.BACKEND_GRAPHQL_URL ??
  'http://127.0.0.1:8001/graphql/';

export async function cleanupE2eData(): Promise<number> {
  const api = await request.newContext();
  try {
    const response = await api.post(backendGraphqlUrl, {
      data: { query: 'mutation { cleanupE2eData { deleted } }' },
      timeout: 15_000,
    });
    if (!response.ok()) {
      throw new Error(`backend returned HTTP ${response.status()}`);
    }

    const payload = (await response.json()) as {
      data?: { cleanupE2eData?: { deleted?: number } };
      errors?: { message?: string }[];
    };
    if (payload.errors?.length) {
      throw new Error(payload.errors[0]?.message ?? 'GraphQL cleanup error');
    }
    return payload.data?.cleanupE2eData?.deleted ?? 0;
  } finally {
    await api.dispose();
  }
}
