# Validation gates

PR #1 installed dependencies and passed five pure graph tests. TypeScript failed on a Cytoscape style property; production build was skipped. PR #2 changes the property to a pixel string and adds database tests.

## Database tests

The Local database validation workflow initializes an ephemeral Supabase CLI configuration and runs migrations against a new local Docker database, never against a linked project. It then runs pgTAP tests as authenticated fixture users. These tests exercise member visibility, owner-only review and invites, linked capture, rollback and cross-community isolation. They are not a substitute for testing actual Supabase Auth/Data API and browser sessions.

Locally, with Docker and the Supabase CLI installed:

```sh
supabase init
supabase db start
supabase test db
supabase stop --no-backup
```

Use an existing local configuration if already initialized. The second migration is additive. Apply both migrations in order only in an isolated environment until tests pass.

## Remaining gates

- Green typecheck and build, then generate and commit a reproducible npm lockfile.
- Validate registration, session transitions, member invitations, graph interaction and citations in real browsers.
- Add Playwright tests with two members plus a third unauthorized account.
- Inspect grants, rate limits, RLS and RPCs before any public release.
- Complete the typed research, publication and learning workflows.
- No production deployment is performed by these workflows.
