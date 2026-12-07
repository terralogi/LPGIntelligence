const BACKEND_GRAPHQL_URL =
  process.env.BACKEND_GRAPHQL_URL ??
  process.env.NEXT_PUBLIC_GRAPHQL_URL ??
  'http://localhost:8000/graphql/';

type GraphQLResponse<T> = {
  data?: T;
  errors?: { message: string }[];
};

export async function graphqlFetch<T>(
  query: string,
  variables?: Record<string, unknown>,
  token?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(BACKEND_GRAPHQL_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `JWT ${token}` } : {}),
      },
      body: JSON.stringify({ query, variables }),
      cache: 'no-store',
    });
  } catch {
    throw new Error('The backend is unavailable. Please try again.');
  }

  let payload: GraphQLResponse<T>;
  try {
    payload = (await response.json()) as GraphQLResponse<T>;
  } catch {
    throw new Error('The backend returned an invalid response.');
  }

  if (payload.errors?.length) {
    throw new Error(payload.errors[0].message || 'Request failed.');
  }
  if (!response.ok || payload.data === undefined) {
    throw new Error('The backend could not complete the request.');
  }
  return payload.data;
}

export { BACKEND_GRAPHQL_URL };
