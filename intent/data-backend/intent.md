# Intent: Data backend

- Status: Accepted
- Product: `github.io` app

## Problem

All portfolio data for the `github.io` app is TypeScript source in `*.data.ts` modules.
A data change, such as a new skill or a new experience narrative, needs a code
commit, a pull request, and a release. Only the bundled site can read the data.
An agent cannot manage the data in conversation.

## Proposed outcome

1. A backend on Cloudflare Workers with a D1 database is the single source of
   truth for the portfolio data.
2. The `github.io` app reads the data from the backend API at runtime. If the
   API fails, the app shows a snapshot that the release build exported from the
   backend.
3. A remote MCP server on Cloudflare Workers is the only management surface.
   There is no admin UI. The owner signs in with GitHub OAuth.
4. A valid write through MCP is public immediately. No release is necessary.
5. The `*.data.ts` modules leave the repository after migration.

## Why

- Edit data without a release.
- Let Claude and other MCP clients manage the data.
- The backend and the MCP server are portfolio proof of backend and AI
  engineering skill.
- Other apps can read the same data through an API.

## Scope

The backend owns all four data sets in the first delivery:

- Skills and skill details.
- Experience narratives, projects, and certifications.
- DevOps Capability Evidence: catalogs, skill evidence, and capability cards.
- DevOps Roadmap and the DevOps Roadmap Skill Inventory.

## Non-goals

- An admin UI.
- Image management. Skill icons and certification badges stay in the app. The
  backend stores only the icon slug. A new custom icon still needs a release.
- A draft and publish workflow, or change history with undo.
- A change to the visual design of the site.
- A change to derived logic such as the Evidence-Calibrated Capability Score.
  The app continues to compute it from the data.

## Affected users and systems

- Site visitors: same content, with data loaded at runtime.
- Owner: manages data through an MCP client such as Claude Code or claude.ai.
- `github.io` app: data access changes from static imports to API reads with a
  snapshot fallback. The app needs loading and failure behavior.
- Release workflow (`.github/workflows/release-github-io.yml`): the build must
  export the fallback snapshot from the backend.
- Data spec tests (`*.data.spec.ts`, `public-evidence-safety.test-helpers.ts`):
  their rules must move to server-side validation.
- New systems: a Cloudflare Worker for the read API, a D1 database, a remote
  MCP server, and a GitHub OAuth app.

## Constraints

- Cost: free plans only. Cloudflare Workers Free gives 100,000 requests per day
  and 10 ms CPU per request. D1 Free gives 5 million row reads per day, 100,000
  row writes per day, and 5 GB storage. Queries fail after a daily limit until
  00:00 UTC.
- Address: a `*.workers.dev` address. There is no custom domain.
- Read access: public and without a key, but browser reads are limited to the
  site origin through CORS.
- Write access: only the owner's GitHub account, through the MCP server.
- Write safety: the server must reject a write that fails schema, reference,
  or public-safety validation. The rules that the spec tests enforce today must
  continue to apply. Examples are public and non-sensitive evidence only, the
  Canonical Evidence Record conflict rule, and Skill Detail Record linkage.
- Resilience: the site must stay usable when the backend is down or over quota.
- Vocabulary: use the terms in `CONCEPTS.md`.
- Repository rules: `apps/github.io/AGENTS.md` requires an approved spec before
  a new dependency or new build tooling.
- Deploy rules: no automatic push, merge, or deploy. Root `AGENTS.md` applies.

## Success criteria

- A data change through an MCP tool appears on the public site without a code
  commit or a release.
- The MCP server rejects an invalid or non-public-safe write with a clear reason.
- With the backend unavailable, each page still renders from the snapshot.
- An account other than the owner cannot write.
- Usage stays inside the free limits in normal operation.
- No `*.data.ts` data module remains in `apps/github.io`.

## Open questions

- Other apps: browser reads are limited to the site origin. How does a second
  app read the data: a server-side call, an added origin, or a later key?
- Snapshot age: the fallback snapshot is as old as the last release. Is that
  acceptable, or must a data write trigger a snapshot refresh?
- Validation: where do the current data spec rules live so that the backend and
  the app tests share one definition?
- Migration: how is the first import from the `*.data.ts` modules verified as
  complete and equal?
- Data model: relational tables for each entity, or JSON documents in D1?
- Caching: does the read API need edge caching to protect the free quota?
- MCP tool shape: one tool set for each entity, or generic record tools?
- Tests and Storybook: which fixtures replace the data modules?
- Backup: does D1 need a scheduled export, given that git no longer holds the data?
- Repository layout: where do the Worker projects live in the Nx workspace, and
  which commit scope do they use?

## Research notes

- Playbook: https://claude.com/blog/the-ai-native-sdlc-playbook
- Cloudflare limits: https://developers.cloudflare.com/workers/platform/pricing/
  and https://developers.cloudflare.com/d1/platform/pricing/
- Remote MCP on Workers: https://developers.cloudflare.com/agents/guides/remote-mcp-server/
  Cloudflare recommends the stateless `createMcpHandler`. It needs no Durable
  Object. `workers-oauth-provider` supports GitHub sign-in and stores grants in KV.
- Alternatives rejected: Supabase pauses a free project after one week of low
  activity. Firebase Firestore cannot host the MCP server on the free plan.
