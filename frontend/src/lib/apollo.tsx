'use client';

import {
  ApolloClient,
  ApolloProvider,
  HttpLink,
  InMemoryCache,
  from,
} from '@apollo/client';
import { onError } from '@apollo/client/link/error';
import { useMemo, type ReactNode } from 'react';

// Same-origin proxy adds the httpOnly JWT cookie server-side, so the browser
// never has to read the token. See app/api/graphql/route.ts.
const GRAPHQL_URL = '/api/graphql';

function makeClient() {
  const http = new HttpLink({ uri: GRAPHQL_URL, credentials: 'same-origin' });

  const errors = onError(({ graphQLErrors, networkError }) => {
    if (process.env.NODE_ENV === 'development') {
      if (graphQLErrors) graphQLErrors.forEach((e) => console.warn('[gql]', e.message));
      if (networkError) console.warn('[net]', networkError);
    }
  });

  return new ApolloClient({
    link: from([errors, http]),
    cache: new InMemoryCache({
      typePolicies: {
        Query: {
          fields: {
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
