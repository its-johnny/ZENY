import { TypePolicies } from '@apollo/client';

export const zenyCachePolicies: TypePolicies = {
  // Merge paginated connections so load-more appends instead of replacing.
  // This avoids duplicate keys caused by updateQuery + cache-and-network.
  UsersConnection: {
    fields: {
      edges: {
        keyArgs: ['search'],
        merge(existing = [], incoming: any[]) {
          return [...existing, ...incoming];
        },
      },
    },
  },
  EventsConnection: {
    fields: {
      edges: {
        keyArgs: ['search', 'visibility'],
        merge(existing = [], incoming: any[]) {
          return [...existing, ...incoming];
        },
      },
    },
  },
};
