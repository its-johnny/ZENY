import { TypePolicies } from '@apollo/client';

// Pagination is handled explicitly via `fetchMore`'s `updateQuery` in each list
// component (events, users, companies, venues, orders). We intentionally do NOT
// define connection `edges` merge policies here:
//
//   1. The previous policies targeted the wrong typenames (`UsersConnection` /
//      `EventsConnection`) — the real GraphQL types are `UserConnection`,
//      `EventConnection`, etc. — so they silently did nothing.
//   2. An `edges` merge alone does not work for cursor pagination unless the
//      parent Query field declares `keyArgs` excluding `first`/`after`; otherwise
//      each page is cached under a distinct store field and never merges.
//
// Combining a (working) edges merge with the components' `updateQuery` would also
// produce duplicate rows. Keeping this empty makes `updateQuery` the single,
// predictable source of truth for appending pages.
export const zenyCachePolicies: TypePolicies = {};
