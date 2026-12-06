# NOEMA — Collective intelligence

**Draft foundation, not production-ready.** A private multi-format knowledge community with deterministic graph discovery. No AI service required.

## Local setup

1. Use Node 22+ and npm. Run `npm install` (the lockfile could not be generated in the authoring environment; generate and commit it before merging).
2. Create an isolated Supabase development project. Apply all SQL files in `supabase/migrations/` in filename order using the SQL editor or an initialized Supabase CLI project. Do not run against unrelated or production databases.
3. Copy `.env.example` to `.env.local` and set the project URL and publishable key. Never use a service-role key in the browser.
4. Configure Supabase email authentication and appropriate local Site URL / redirect URLs.
5. Run `npm run dev`; visit http://localhost:3000.
6. Run `npm test`, `npm run typecheck`, `npm run build`.

## Implemented draft scope

Create/join communities with one-use tokens, Supabase email/password sign-in, append-only source and knowledge nodes, RLS membership checks, relationship proposals and owner review, graph visualization, bounded deterministic intersection search, basic perspectives/research/publication node views, Markdown export, personal contribution view.

## Manual acceptance check

Create two test accounts and two unrelated communities. Invite account B to A's community. Add two sources and a shared concept, propose connections and accept them as owner. Check the collider and private journal. Confirm the unrelated community cannot read nodes, edges or memberships or insert cross-community edges, even via direct REST requests. Test expired/reused invites and review permissions. Do not deploy until these checks and automated RLS tests pass.

## Limitations and merge gates

- PR #1 CI installed dependencies and passed five graph unit tests; typecheck failed on Cytoscape styling, so build was skipped. This follow-up fixes that style type and adds atomic capture. Follow-up checks and database/browser validation are not yet confirmed. No deployment.
- Missing lockfile, database/Playwright tests and generated database types. The included unit tests are intended to check pure graph logic.
- Uses browser Supabase authentication and direct RLS-constrained data access. SSR cookie auth, password recovery, robust session race handling and server-side validation are deferred. Review before production.
- Owner/member only; no invitation revocation UI, role administration, profile editing, moderation or account deletion.
- Append-only generic graph nodes rather than complete typed workflows. No edits, drafts, revisions, source metadata fetch, comments, expeditions, public sharing, publication review, research board, full-text search or time machine.
- Graph results are limited to the newest 300 nodes and 1,000 edges, not server-side graph traversal or pagination. Displayed counts are for the loaded window. No benchmark.
- CSS implements the initial design tokens; Tailwind/shadcn and full accessibility validation remain deferred.
- Public landing page is minimal. No seeded fake production activity.
- Review grants, SECURITY DEFINER functions, RLS, abuse controls, auth, dependency advisories and all privacy boundaries before merge.

See docs/architecture.md for the initial data model and further work.

### Linked capture
Open a source and click Capture insight, or select nodes while creating a contribution. Idea Collider preselects both nodes when starting a research question. The capture RPC saves a node and proposed edges in a single transaction under caller RLS; owner review is still required. Apply both migrations before use.

### Research Laboratory
Select a research project, attach existing items as proposed arguments or related evidence, inspect their review states and source trails, and generate a human-editable brief outline. Source trails use accepted direct source connections or accepted outgoing references from accepted project-linked nodes. No AI or extra schema is needed. Results are bounded by the existing graph window; up to four source links plus the project can be attached during capture. Review and expand citations manually. Six additional unit tests cover grouping, direction, provenance and draft composition. Browser validation remains required.

### Knowledge Universe and Discover
Explore a bounded graph with node and source type, relation, review-state and text filters. Focus on a node and expand one to three hops, inspect incoming/outgoing provenance, follow neighbors, zoom, fit, or expand the canvas. Discovery sorts by newest, unique accepted neighbor count, or fewest accepted neighbors. No AI and no new database schema. All results are scoped to the loaded graph; filters may hide intermediate connections, and counts do not represent truth or expertise. Seven pure graph/discovery tests were added. PR #3 application CI succeeded; its database workflow failed during CLI latest-release resolution (rate limit), before tests ran. The workflow now pins a known CLI release (2.81.3, pre-release) and guards cleanup; verify compatibility in CI before merging.

### Intellectual Expeditions
Members create and join ordered community learning journeys (1–20 steps), link existing knowledge, and persist their own completion and private reflections. Explicit sharing opens an ordinary contribution draft for review before publication. Apply the new expedition migration after the existing migrations. The member API enforces own-user progress and tenant-scoped foreign keys. The creator may append steps within the position limit through the API; editing, deletion, versioning, leave/join UX and collaborative coauthoring are deferred. No AI dependencies or production deployment. CI and real browser validation are required before release.

### Intellectual Passport
My Mind now presents a private, community-scoped portfolio: authored records, accepted/proposed relationships, a graph including reviewed adjacent knowledge, concept exploration, current activity milestones, and learning progress from the latest 50 enrollments. Exports contain counts and earned labels only, not source/learning titles, other members' text or private reflections. The passport uses existing RLS-protected data and no new migration or AI. It is a bounded current snapshot, not a historical credential. Public profiles, user-defined interests, bookmarks, persistent achievement history and exact graph-wide counts remain deferred. Seven new pure tests cover privacy-preserving export, graph boundaries and learning totals. Browser validation is pending.

### Consolidated V1 release candidate
This branch consolidates the remaining planned increments into one PR. It adds private revisions, bookmarks, administration, an explicit separate public article release, source-backed Collider explanations, cross-format discovery, and browser acceptance CI. Apply all migrations in filename order to a disposable development environment first. Public releases contain only separately entered text; only owners may publish their own articles. Withdrawal removes the app copy but cannot undo external copies. Private revision history is visible within the community. Account deletion, granular role expansion, audit retention, historical graph replay, domain taxonomy, rate limiting and full production security review remain release gates. Browser tests use local-only credentials and a disposable Supabase instance. No live deployment or billing change is performed.

### Design system
NOEMA uses a white-first editorial theme with light green actions, graphite navigation and charcoal/black text. See [design tokens and contrast checks](docs/design-system.md).
