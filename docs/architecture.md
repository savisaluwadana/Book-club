# Draft architecture

Next.js App Router hosts a browser workspace. Supabase Auth supplies a user token and the publishable key; PostgreSQL RLS is the authorization boundary. The API is Supabase's Data API. No privileged key is shipped. The first release uses ordinary PostgreSQL rather than a graph database.

```mermaid
flowchart TD
 U[Member browser] --> A[Supabase Auth]
 U --> W[Next.js workspace]
 W --> G[Cytoscape and bounded local graph engine]
 W --> R[Supabase Data API]
 R --> P[PostgreSQL RLS]
 P --> N[Nodes and edges]
 P --> M[Communities and memberships]
 R --> F[Checked atomic RPCs]
 F --> M
 F --> N
```

Communities own nodes. Edges carry two composite foreign keys (community_id, node_id), preventing cross-tenant connections. Membership is the scope check; the owner alone can accept, dispute or reject proposed edges. Reviews retain attribution. Invitation tokens are hashed in the database, expire after seven days and are single-use. Privileged functions use fixed search_path and explicit caller checks. The private helpers are not in the exposed API schema. Validate all this against an isolated Supabase instance before release.

The collider builds an adjacency list of accepted edges only and returns common neighbors and a bounded shortest path (four hops, undirected interpretation for exploration). It does not claim causality or truth. No path in the loaded window does not prove no relationship exists.

```mermaid
erDiagram
 COMMUNITIES ||--o{ MEMBERSHIPS : includes
 COMMUNITIES ||--o{ INVITATIONS : issues
 COMMUNITIES ||--o{ NODES : owns
 NODES ||--o{ EDGES : originates
 NODES ||--o{ EDGES : receives
 EDGES ||--o{ EDGE_REVIEWS : records
```

Next steps: authenticated server-rendered routes and cookie refresh; database policy tests and SQL migration validation; typed source/contribution/research/publication tables and transactional mutations; actual project board and citations; invitation revocation; graph neighborhood API and full-text indexing; CI lockfile and Playwright; accessibility review. Optional AI must only suggest connections and never silently validate them.
