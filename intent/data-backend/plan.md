# Plan: Data backend (from intent.md and spec.md)

- Status: Accepted
- Slicing: two pull requests. PR 1 is the backend. PR 2 is the app.
- Requirement ids (R1 to R31) and concern numbers refer to [spec.md](spec.md).

## Files that change

### PR 1: backend (branch `feat/data-backend`)

**`packages/schema` (new, scope `schema`)**

- `package.json` (`@benkim0414/schema`, exports `.`, `./d1`, `./fixtures`),
  `project.json`, `tsconfig.json`, `.eslintrc.json`, `vitest.config.ts`
- `src/records/*.ts`: one Zod schema and type for each collection: `skill`,
  `highlighted-skills`, `certification`, `experience`, `project`,
  `skill-detail`, `initiative`, `capability`, `evidence`,
  `capability-projection`, `roadmap-node`, `roadmap-gap`
- `src/collections.ts`: the collection registry (name, schema, id field)
- `src/dataset.ts`: the data set schema and version
- `src/rules/*.ts`: `references`, `linkage`, `publication`, `public-safety`,
  `shape`, and `index.ts` with `validateDataset`. Plain functions, no Zod
- `src/fixtures/dataset.ts`: one small synthetic data set
- `src/d1/mappers/*.ts`: record to rows and rows to record, for each collection
- `src/d1/write.ts`: builds `{ sql, params }` statements for upsert, delete,
  reorder, snapshot row, and audit row
- `src/d1/read.ts`: reads the snapshot row. Rebuilds the data set from tables
- `src/d1/render-sql.ts`: renders statements as literal SQL for the import
- `migrations/0001_init.sql`: entity tables, link tables, `snapshots`,
  `audit_log`
- `scripts/build-import-sql.ts`: seed JSON to validated import SQL
- A `*.spec.ts` file beside each source file

**`apps/api`, `apps/mcp`, `apps/auth` (new, scopes `api`, `mcp`, `auth`)**

- Each: `package.json`, `project.json`, `wrangler.jsonc`, `tsconfig.json`,
  `.eslintrc.json`, `vitest.config.ts`
- `apps/api/src/index.ts` (routes), `src/cors.ts` (origin allowlist), specs
- `apps/mcp/src/index.ts` (`createMcpHandler` in `OAuthResourceServer`),
  `src/server.ts` (tool registration), `src/tools/*.ts` (the nine tools),
  `src/write.ts` (validate, then one D1 batch), specs
- `apps/auth/src/index.ts` (`OAuthAuthorizationServer` routes),
  `src/github.ts` (authorize address, code exchange, login check),
  `src/consent.ts`, specs

**Seed export (temporary, removed in PR 2)**

- `apps/github.io/src/migration/build-dataset.ts`: builds the data set from
  the current `*.data.ts` modules
- `apps/github.io/src/migration/seed.spec.ts`: validates it. Writes
  `tmp/data-backend/seed.json` when `SEED_OUT` is set
- `apps/github.io/src/migration/verify-import.spec.ts`: compares
  `/v1/snapshot` with the module data set when `DATA_API_URL` is set

Step 4 canonicalizes the module data set through `datasetSchema.parse` and a
JSON round-trip before validation, writing, and the R28 comparison. The raw
modules contain explicit `undefined` properties and nested skill certification
ids that the canonical schema omits, so a raw object comparison cannot be the
R28 gate. `seed.spec.ts` pins the canonical JSON form.

**Approved PR 1 data corrections (scope `github.io`)**

Step 4 found five violations in the current data (concern 11). The coordinator
approved these targeted corrections as a PR 1 departure. PR 2 still owns the
removal of the data modules. PR 1 changes these real-data files and specs:

- `apps/github.io/src/app/projects/project-list.data.ts`: remove the dangling
  `evidenceIds` from `dotfiles` and `homelab`, and remove the unsupported
  `developer-experience` capability key from `dotfiles`. Keep the valid
  `homelab` capability keys.
- `apps/github.io/src/app/projects/project-card.spec.tsx`: replace the pinned
  assertions for the removed fields.
- `apps/github.io/src/app/devops-capability-evidence/continuous-delivery-evidence.data.ts`:
  rephrase the `serialized-deployment-process` and
  `deployment-failure-notification` limitation facts so that the general
  public-safety rules accept them. The meaning stays the same.
- `apps/github.io/src/app/devops-capability-evidence/continuous-delivery-evidence.data.spec.ts`:
  update the pinned limitation assertion.
- `intent/data-backend/plan.md`: record this approved departure.

**Repository**

- `package.json`, `pnpm-lock.yaml`: `zod`, `agents`,
  `@modelcontextprotocol/server`, `@cloudflare/workers-oauth-provider`,
  `wrangler`, `@cloudflare/vitest-plugin`
- `pnpm-workspace.yaml`: allow the `workerd` build that the local D1 test
  plugin needs. Also record `core-js-pure: false` for the `agents`
  dependency. Its postinstall only prints a funding notice, and pnpm 11
  `strictDepBuilds` fails each install until this decision exists. This is
  dependency setup, not a product change
- `.github/workflows/deploy-backend.yml` (new),
  `scripts/backend-deploy-workflow.test.mjs` (new)
- `scripts/commit-scope-policy.mjs`, `scripts/commit-scope-policy.test.mjs`,
  `docs/agents/commit-scopes.md`: four scopes and path ownership
- `AGENTS.md`: the deploy-on-merge exception (concern 2)
- `docs/runbooks/data-backend.md` (new): prerequisites, import, restore
- `CONCEPTS.md`: new terms for the data set, a collection, and the fallback
  snapshot
- `intent/data-backend/spec.md`: correction to concern 3 (see Risks)

**Approved PR 1 Cloudflare bootstrap Terraform (scope `github.io`)**

The owner approved a small Terraform setup for the one-time Cloudflare
prerequisites of the backend Workers. It creates the D1 database, the OAuth KV
namespace, and the deploy account API token in `infra/cloudflare/github-io/`.

- `infra/cloudflare/github-io/main.tf` (new): D1 database, KV namespace, and
  deploy account API token resources, with outputs for the ids and token
- `infra/cloudflare/github-io/.terraform.lock.hcl` (new): pinned Cloudflare
  provider selection
- `infra/cloudflare/github-io/README.md` (new): bootstrap token, apply steps,
  output use, and state safety
- `.gitignore`: ignore `.terraform/`, Terraform plans, and state files
- `scripts/commit-scope-policy.mjs`, `scripts/commit-scope-policy.test.mjs`,
  `docs/agents/commit-scopes.md`: `infra/cloudflare/github-io/` belongs to the
  existing `github.io` scope

### PR 1 gate fixes (branch `fix/data-backend-gate`)

The owner approved these fixes after gate step 5 found them. They merge and
deploy before PR 2, because PR 2 removes the data modules.

**Evidence proof URL (R2, scope `schema`)**

The 0001 `evidence` table and its mapper had no `proofUrl` field. Five
certification records had the value only in the snapshot row, so
`validate_dataset` reported a difference.

- `packages/schema/migrations/0002_evidence_proof_url.sql` (new): adds the
  column and copies the values from the snapshot row
- `packages/schema/src/d1/mappers/evidence.ts` and its spec: maps the field.
  The spec fails when a new schema field has no mapping
- `packages/schema/src/d1/migrations.spec.ts` (new): tests the backfill

**Table positions (R2, scopes `schema` and `mcp`)**

An insert, a move, or a delete wrote only the position of the changed record.
The table order could then differ from the snapshot order.

- `packages/schema/src/d1/write.ts` and its spec: one more statement in the
  same batch numbers the other rows again
- `apps/mcp/src/write.spec.ts`: `validate_dataset` reports no difference
  after an insert at a position and after a delete

**CPU time (concern 3, scopes `schema` and `mcp`)**

Gate step 5 measured 35 ms for an `upsert_record` and 46 ms for a
`delete_record`, above the limit of 10 ms. The write path parsed the complete
data set with Zod, which this plan did not intend. No rule changes.

- `packages/schema/src/rules/index.ts` and its spec: `validateRecord` parses
  one record. `validateDatasetRules` runs all data set rules without Zod.
  `validateDataset` still does both for the import and `validate_dataset`
- `packages/schema/src/d1/write.ts` and its spec: the snapshot chunks use
  string slices, not a loop over each character
- `apps/mcp/src/write.ts` and its spec: a write uses the two functions. It
  stores the parsed record, so that a field that the schema does not know
  cannot reach the public snapshot without a rule check (R21)

Gate step 5 was repeated on 2026-12-29 after the deploy. The behavior checks
passed, and `validate_dataset` reported no difference. One request each used
26 ms for a valid `upsert_record`, 23 ms for a `delete_record`, and 13 ms for a
rejected write. `validate_dataset` used 89 to 146 ms. An API snapshot read used
1 to 4 ms.

**Owner decisions (2026-12-29)**

- The owner accepts MCP requests above the 10 ms limit. Only the owner uses the
  MCP server, for occasional edits, and the public API is a separate Worker
  below the limit. Cloudflare permits infrequent use above the limit and can
  stop a Worker with error 1102 if it occurs consistently. A write is one D1
  transaction, so a stopped request cannot leave a partial write. After an
  error 1102, use `get_record` to see if the write was applied.
- The owner accepts the automated `auth` test as the proof that another GitHub
  login is refused (R20). There was no live test with a second account.

### PR 2: app (new branch from `main` after the import)

**`packages/schema` (scope `schema`)**

- `src/fixtures/dataset.ts` and its spec: a second, larger synthetic data set,
  `syntheticPortfolioDataset`. App tests, stories, and local development
  without an API address use it. The small fixture stays the input of the
  rule and mapper tests

**`apps/github.io` (scope `github.io`)**

- New `src/app/data/portfolio-data.tsx`: context, provider, `usePortfolioData`
- New `src/app/data/load-portfolio-data.ts`: API request, 2 second limit,
  schema check, fallback to `data/snapshot.json`
- New `src/app/data/derive.ts`: data set to the shapes that components use
  today. It reuses `getCapabilityEvidenceScores`
  (`devops-capability-evidence.scoring.ts`), `resolveSkillDetail`
  (`skill-detail-resolver.ts`), and the badge map
  (`cncf-certification-badges.ts`)
- New `src/app/data/portfolio-data-skeleton.tsx`: Astryx `Skeleton` content
- New `src/test-support/render-with-portfolio-data.tsx`: test helper
- Changed consumers: `app.tsx`, `global-navigation-layout.tsx`,
  `home/home-page.tsx`, `skills/skills-page.tsx`, `skills/skill-token.tsx`,
  `skills/skill-detail-route.tsx`, `devops-roadmap/devops-roadmap.tsx`,
  `devops-roadmap/devops-roadmap-stepper.tsx`,
  `devops-roadmap/devops-roadmap-node.tsx`,
  `devops-capability-evidence/capability-evidence.tsx`,
  `devops-capability-evidence/dora-capability-card.evidence.ts`
- Changed types: the `*.types.ts` files re-export record types from
  `@benkim0414/schema`
- Changed tests and stories: about 52 `*.spec.*` files and 22
  `*.stories.tsx` files move from data modules to fixtures. Pattern:
  `skills/skill-card.stories.tsx`, `home/home-page.spec.tsx`.
  `.storybook/preview.ts` gets a fixture provider decorator
- Deleted: all 38 `*.data.ts` modules, their `*.data.spec.ts` files,
  `capability-evidence-initiatives.ts`, `skill-detail-sources.ts`,
  `public-evidence-safety.test-helpers.ts` and its spec, and `src/migration/`
- `package.json` (workspace dependency), `project.json` (build input
  `VITE_DATA_API_URL`), `vite.config.ts` (release build needs the API address
  and the snapshot file)

**Repository**

- New `scripts/github-io-data-snapshot.mjs`: download, validate, write
  `apps/github.io/public/data/snapshot.json`. The existing `github-io-`
  ownership rule covers it
- `.github/workflows/release-github-io.yml`: snapshot step before the build.
  `snapshot.json` as a third release asset, taken from the release archive
- `scripts/github-io-release-workflows.test.mjs`,
  `scripts/test-support/github-io-workflow-boundary.mjs`,
  `scripts/github-io-data-snapshot.test.mjs` (new)
- `scripts/github-io-release-recovery.test.mjs`: three release assets, and no
  second download in a recovery
- `scripts/github-io-build-version.test.mjs`: the release build guard
- `scripts/github-io-release-config.test.mjs`: the build input
  `VITE_DATA_API_URL`
- `package.json`: the snapshot test in `test:release:github.io`
- `.gitignore`: `apps/github.io/public/data/`
- `docs/runbooks/data-backend.md`: snapshot and release notes

## Order of work

### PR 1

1. Scope policy: add `api`, `mcp`, `auth`, `schema` and their paths, with
   tests first. (R31, concern 12)
2. `packages/schema` records, collections, and data set schema, with the
   synthetic fixtures. (R25, R26)
3. `packages/schema` rules. Move each general rule from the `*.data.spec.ts`
   files and `public-evidence-safety.test-helpers.ts`. Write one failing
   fixture for each rule first. (R21, R22)
4. Seed export in `apps/github.io/src/migration`. Run the rules on the real
   data. Stop and report each record that fails. Do not weaken a rule.
   (R27, concern 11)
5. D1 migration, mappers, write statements, and read functions, tested on a
   local D1 with `cloudflareTest`, `readD1Migrations`, and a Miniflare D1
   binding. Round trip: fixture data set to tables to data set. Step 5 does
   not need the `wrangler` CLI. (R1, R2, R3)
6. `apps/api`: routes, `ETag`, `304`, CORS allowlist. (R4 to R7)
7. `apps/auth`: GitHub sign-in and the one-login check. (R20)
8. `apps/mcp`: the nine tools and the write path with the audit row.
   (R17 to R19, R21 to R24)
9. Import SQL script and `render-sql.ts`. (R27)
10. Deploy workflow and its test, the `AGENTS.md` exception, the runbook
    with the Time Travel restore steps, and the `CONCEPTS.md` terms.
    (R16, R29, concern 2)

### Gate between the pull requests (owner actions, in the runbook)

1. Before the merge: create the D1 database, the KV namespace, and the GitHub
   OAuth app. Put the D1 and KV ids in the `wrangler.jsonc` files. Set the
   Worker secrets and the GitHub environment secrets. (concern 13)
2. Merge PR 1. The workflow applies the migration and deploys `auth`, `mcp`,
   and `api`.
3. Build the seed and the import SQL. Apply it with
   `wrangler d1 execute --remote --file`.
4. Run `verify-import.spec.ts` against the deployed API. It must pass. (R28)
5. Connect an MCP client. Do one write and one rejected write. Measure CPU
   time in the Cloudflare dashboard. (concern 3)
6. Set the repository variable `DATA_API_URL`.

### PR 2

11. Data provider, loader, and `derive.ts`, with tests for each fallback
    cause. (R8, R9, R10)
12. Shell and skeleton: navigation renders, search is disabled, and the
    content region shows the skeleton until data is ready. Not-found waits
    for data. (R8, R11)
13. Move each consumer to `usePortfolioData`, one page group for each commit:
    skills, home, roadmap, capability evidence, global search.
14. Move specs and stories to fixtures. Remove the data modules, the pinned
    tests, and `src/migration/`. (R12, R26)
15. Snapshot script and the release workflow change, with workflow tests
    first. (R13, R14, R15)
16. Runbook update. Merge. The release builds with the first snapshot.

Each step uses test-driven development, as the repository `tdd` skill
describes. Each commit has one scope.

## Risks

- **CPU limit of 10 ms (concern 3).** The write path parses the snapshot,
  validates, and builds a batch. Design response: Zod validates only the
  changed record, data set rules are plain functions, and the read API returns
  the stored snapshot text without a parse. Gate step 5 measures the real
  value. If a write exceeds the limit, the work stops for an owner decision.
- **Spec correction (concern 3).** Primary documents give 1,000 D1 queries
  for each request on the free plan. One `batch()` counts as one query and
  is one transaction. The value of 50 in the spec is the subrequest limit.
  A statement takes 100 bound parameters at most, so link-row inserts are
  split.
- **D1 statement size (R23, R27).** D1 limits one SQL statement to 100,000
  bytes. The snapshot stays one row, but `buildSnapshotStatements` writes its
  JSON in chunks of 16,000 UTF-16 code units at most. The first statement inserts or
  replaces the row, and later statements concatenate their chunk in the same
  batch. The import SQL uses the same statements, so every rendered statement
  stays below the limit. The first remote import exceeded the limit and rolled
  back. Rerun it after this fix.
- **Current data fails a rule (concern 11).** Step 4 finds this early, before
  any Worker code exists.
- **Relational mapping cost (concern 6).** Twelve collections need mappers.
  The round-trip test in step 5 is the control. `validate_dataset` detects a
  difference between tables and the snapshot row.
- **Cloudflare interfaces are new (concern 8).** `createMcpHandler`,
  `OAuthAuthorizationServer`, and `@cloudflare/vitest-plugin` are recent. Read
  the current documents before steps 5, 7, and 8. The one-login check is our
  code in the callback, not a library feature.
- **First deploy needs the prerequisites (concern 13).** The deploy workflow
  fails if the ids or secrets are missing. The gate puts them before the merge.
- **Large test change in PR 2.** About 74 spec and story files change. Tests
  that assert real content lose that assertion. Step 13 keeps each page group
  in its own commit, so that a failure is easy to locate.
- **Release workflow tests pin the workflow text.** The snapshot step changes
  `release-github-io.yml`, the boundary fixture, and the asset loop. The
  recover path must not download a new snapshot. It takes `snapshot.json`
  from the saved archive.
- **Scripts import TypeScript from `packages/schema`.** The snapshot script
  and the import script run on Node 24 type stripping. The package must use
  erasable syntax and `.ts` import extensions. If this fails, add a small
  build step for the package.
- **Shared request quota (concern 4)** and **snapshot age (concern 5)** stay
  as the spec accepts them. This plan adds no control.
- **Loading state (concern 10).** The skeleton must not move the page layout
  when data arrives. The mobile layout checks cover this.

## Proof

**Automated**

- `pnpm nx test schema`: each record schema accepts the fixture. Each rule
  rejects its failing fixture and names the record and field (R21, R22, R25).
  Mapper round trip on local D1 (R2). `render-sql` output gives the same rows
  as bound statements (R27)
- `pnpm nx test api`: snapshot, collection, and record routes (R4). `ETag`
  and `304` (R6). CORS header for a listed origin only (R5). `405` for a
  write method (R7)
- `pnpm nx test auth`: the configured login gets a grant. Another login is
  refused (R20)
- `pnpm nx test mcp`: no token gives `401` (R20). Each tool (R18, R19). A
  valid write changes tables, snapshot, and audit log in one batch (R23,
  R24). An invalid write changes nothing (R22)
- `pnpm nx test github.io`: loader falls back on network error, error
  status, invalid body, and 2 second limit (R9). Each route renders from the
  fixture snapshot (R10). Unknown skill shows not-found only after data (R11)
- `pnpm test:commit-scopes`: new scopes and paths (R31)
- `node --test scripts/backend-deploy-workflow.test.mjs`: migrations run
  before deploy (R29)
- `pnpm test:release:github.io`: snapshot step precedes the build, a failed
  download stops the release, three release assets (R13, R14, R15)
- `pnpm nx lint` and `pnpm nx build` for each changed project
- `rg --files apps/github.io -g '*.data.ts'` returns nothing (R12)

**Manual, recorded in the pull request**

- `verify-import.spec.ts` passes against the deployed API (R28)
- Through an MCP client: `upsert_record` on a skill appears on the public
  site after a reload, without a release (R23). A record with a prohibited
  pattern is rejected (R21). `list_audit_log` shows the write (R24)
- A second GitHub account cannot complete sign-in (R20)
- With the API address blocked in the browser, each page renders from the
  snapshot (R10)
- CPU time for a write and for a read in the Cloudflare dashboard (R30)
- `wrangler d1 time-travel info` returns a restore point for the database,
  and the runbook gives the restore steps (R16)
- `pnpm nx run github.io:verify-mobile-layout-browser` and a Storybook check
  of the skeleton
