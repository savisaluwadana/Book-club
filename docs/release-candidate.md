# NOEMA V1 release candidate

This single PR consolidates the originally proposed PRs 7–12 into a reviewable branch. The application remains deterministic-first.

## Acceptance and release gates

- [ ] Dependency install, 35 pure unit tests (existing 32 plus 3), TypeScript, production build.
- [ ] All migrations and database policy tests on disposable Supabase (existing 29 assertions plus 22 new).
- [ ] Browser acceptance: owner/member sign-in, invitation, source and insight capture, relationship authorization, outsider isolation, separate public release and withdrawal.
- [ ] Manual desktop and mobile walkthrough including expeditions, passport, journal, editing, history, saved knowledge, administration.
- [ ] Generate and commit package-lock.json, switch CI to npm ci, review dependencies and advisories.
- [ ] Complete release security review, including session invalidation after member removal, abuse controls, privileged function audit, deletion/privacy workflows and production configuration.
- [ ] Choose an authorized, dedicated Supabase project and Vercel project; do not reuse unrelated resources.
- [ ] Apply reviewed migrations to staging, configure publishable key, email verification and redirect URLs, smoke-test staging; then explicitly approve production deployment.

## Deliberate scope restrictions

Public release is an independently authored copy of a private publication; only owners may publish their own work. No automatic copying of graph data, contributor information, source links or reflections. Withdrawal deletes the app's public copy, not third-party copies. Prior revisions remain visible to the private community. Bookmarks are private; removing membership cascades the user's private bookmark and learning progress rows, but shared contributions remain. Moderation resolves or dismisses reports; it does not yet hide/delete content. Account deletion, granular moderation roles, public profiles, exact historical graph reconstruction, full-text search/pagination, server-side session handling, profile names and production rate limits are deferred. Current discovery remains based on the loaded graph. The browser test is one core acceptance path, not exhaustive E2E coverage.

No production deployment or database mutation was performed. CI results must be verified before merge. Do not call this production-ready until the release gates are satisfied.
