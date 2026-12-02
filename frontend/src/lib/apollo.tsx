'use client';

import {
  ApolloClient,
  ApolloProvider,
  HttpLink,
  InMemoryCache,
  from,
} from '@apollo/client';
import { setContext } from '@apollo/client/link/context';
import { onError } from '@apollo/client/link/error';
import { useMemo, type ReactNode } from 'react';

const GRAPHQL_URL =
  process.env.NEXT_PUBLIC_GRAPHQL_URL ?? 'http://localhost:8000/graphql/';

function readToken(): string | null {
  if (typeof window === 'undefined') return null;
  return window.localStorage.getItem('lpgdel.jwt');
}

function makeClient() {
  const http = new HttpLink({ uri: GRAPHQL_URL });

  const auth = setContext((_, { headers }) => {
    const token = readToken();
    return {
      headers: {
        ...headers,
        ...(token ? { Authorization: `JWT ${token}` } : {}),
      },
    };
  });

  const errors = onError(({ graphQLErrors, networkError }) => {
    // Keep console noise low in prod; surface via UI error states instead.
    if (process.env.NODE_ENV === 'development') {
      if (graphQLErrors) graphQLErrors.forEach((e) => console.warn('[gql]', e.message));
      if (networkError) console.warn('[net]', networkError);
    }
    // Expired token → force re-login (UX: avoid silent failures on ops floor)
    if (
      graphQLErrors?.some((e) =>
        /signature|expired|invalid|unauthenticated/i.test(e.message),
      )
    ) {
      if (typeof window !== 'undefined') {
        window.localStorage.removeItem('lpgdel.jwt');
      }
    }
  });

  return new ApolloClient({
    link: from([auth, errors, http]),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
            // Append-friendly pagination if backend adds it later
            allCylinders: { keyArgs: ['status', 'brandId'], merge: false },
          },
        },
      },
    }),
    defaultOptions: {
      watchQuery: { fetchPolicy: 'cache-and-network', errorPolicy: 'all' },
      query: { fetchPolicy: 'network-only', errorPolicy: 'all' },
    },
  });
}

export function ApolloAppProvider({ children }: { children: ReactNode }) {
  const client = useMemo(makeClient, []);
  return <ApolloProvider client={client}>{children}</ApolloProvider>;
}

export function saveToken(token: string) {
  window.localStorage.setItem('lpgdel.jwt', token);
}

export function clearToken() {
  window.localStorage.removeItem('lpgdel.jwt');
}

export function hasToken(): boolean {
  return readToken() !== null;
}
