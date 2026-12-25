# Spec: Data backend

- From: [intent.md](intent.md) (Accepted)
- Status: Accepted
- Product: `github.io` app
- Repository guidance applied: `CONCEPTS.md`, `AGENTS.md`,
  `apps/github.io/AGENTS.md`, `docs/agents/commit-scopes.md`

This spec gives the requirements and the design. The file-level changes, the
order of work, and the tests belong to `plan.md`.

## Requirements

### Storage

- R1. A Cloudflare D1 database is the single source of truth for all four data
  sets: skills and skill details. Experience Narratives, projects, and
  certifications. DevOps Capability Evidence. The DevOps Roadmap and the DevOps
  Roadmap Skill Inventory.
- R2. D1 stores the records in relational tables: one table for each entity,
  and link tables with foreign keys for each relation and each ordered list.
- R3. Only curated records and curated projections are stored. The app
  continues to compute derived values, for example the Evidence-Calibrated
  Capability Score and the resolved skill detail.

### Read API

- R4. `GET /v1/snapshot` returns the complete data set as one JSON document
  with a data set version. `GET /v1/{collection}` and
  `GET /v1/{collection}/{id}` return one collection or one record.
- R5. Reads need no key. The API sends CORS headers only for the origins in a
  configured allowlist. The first entry is the site origin. A server-side
  client can read without a change.
- R6. A read after a successful write returns the new data. Each response has
  an `ETag` and `Cache-Control: no-cache`, so that a client revalidates and
  can receive `304 Not Modified`.
- R7. The API has no write route.

### App

- R8. The app requests `/v1/snapshot` first and shows a loading state.
- R9. The app shows the fallback snapshot when the API gives a network error,
  an error status, a response that fails schema validation, or no response
  in 2 seconds.
- R10. Each page renders completely from the fallback snapshot.
- R11. A not-found result for a record, for example an unknown skill, is
  decided only after the data is available.
- R12. No `*.data.ts` data module remains in `apps/github.io` after migration.

### Fallback snapshot and backup

- R13. The release build downloads `/v1/snapshot`, validates it against the
  shared schema, and bundles it as the fallback snapshot.
- R14. The release fails when the download fails or the snapshot is invalid.
- R15. Each release attaches the snapshot JSON to the GitHub Release.
- R16. D1 Time Travel is the restore path for recent mistakes. The free plan
  keeps 7 days.

### MCP server

- R17. A remote MCP server on Cloudflare Workers is the only write path. There
  is no admin UI.
- R18. The server has generic record tools. Each tool takes a collection name:
  `list_collections`, `describe_collection`, `list_records`, `get_record`,
  `upsert_record`, `delete_record`, `reorder_records`, `validate_dataset`,
  and `list_audit_log`.
- R19. `describe_collection` returns the JSON schema of the collection, so
  that a client can build a valid record.
- R20. Each MCP request needs a token from GitHub OAuth sign-in. Only one
  configured GitHub login is permitted. Each other account is refused.

### Write safety

- R21. A write is applied only when the complete data set is valid after the
  change. The checks are schema, references, and public-safety rules.
- R22. A rejected write changes nothing and returns each failed rule with the
  record id and the field.
- R23. A valid write is public on the next API read. There is no draft state.
- R24. The server records each write in an audit log: time, GitHub login,
  tool, collection, record id, the record before, and the record after.
  `list_audit_log` reads it. There is no undo tool.

### Shared definition and tests

- R25. One shared package defines the Zod schemas, the TypeScript types, the
  validation rules, and synthetic fixtures. The Workers and the app use it.
- R26. App tests and Storybook use only the synthetic fixtures. They do not
  use real portfolio data and they do not call the backend.

### Migration

- R27. A one-time import loads the current `*.data.ts` content through the
  same validation as an MCP write.
- R28. The import is verified before the data modules are removed: the data
  set that the API returns equals the data set that the modules produce.

### Delivery

- R29. A merge to `main` deploys the Workers and applies the D1 migrations.
  Migrations run before the Worker deploy.
- R30. Normal operation stays inside the Cloudflare free limits.
- R31. Commits use one scope for each project: `api`, `mcp`, `auth`, and
  `schema`.

## Design

### Components

| Project           | Role                                   | Bindings                                     |
| ----------------- | -------------------------------------- | -------------------------------------------- |
| `apps/api`        | Public read API (R4 to R7)             | D1                                           |
| `apps/mcp`        | MCP server, the only writer (R17, R18) | D1, service binding to `auth`                |
| `apps/auth`       | OAuth authorization server (R20)       | KV for grants, GitHub OAuth app secrets      |
| `packages/schema` | Schemas, rules, D1 access, fixtures    | None. A separate entry point holds D1 access |
| `apps/github.io`  | Site. Reads the API or the snapshot    | None                                         |

- Each Worker uses a `*.workers.dev` address.
- `apps/mcp` uses the stateless `createMcpHandler` from the Cloudflare Agents
  SDK, wrapped in `OAuthResourceServer`. It needs no Durable Object.
- `apps/auth` uses `OAuthAuthorizationServer` from
  `@cloudflare/workers-oauth-provider` with GitHub as the upstream sign-in.
  After sign-in it compares the GitHub login with one configured value and
  refuses each other login.
- The app imports only the schema entry point of `packages/schema`, so that
  D1 code does not enter the browser bundle.

### Data model

Collections are the unit of the API and of the MCP tools. Each collection maps
to one entity table and its link tables.

| Collection               | Content                                                                           |
| ------------------------ | --------------------------------------------------------------------------------- |
| `skills`                 | Skill records, categories, keywords, certification links                          |
| `highlighted-skills`     | The ordered top skills                                                            |
| `certifications`         | Certification records and metadata. The badge is a slug                           |
| `experiences`            | Experience Narratives and their links                                             |
| `projects`               | Projects, project skills, and links                                               |
| `skill-details`          | Skill Detail Records                                                              |
| `initiatives`            | Capability evidence initiatives                                                   |
| `capabilities`           | The ten DORA capabilities: labels and card descriptions                           |
| `evidence`               | Canonical Evidence Records, with metrics, facts, and capability links             |
| `capability-projections` | Compact Capability Projections: ordered evidence ids and the supplemental summary |
| `roadmap-nodes`          | DevOps Roadmap items and Skill Inventory nodes                                    |
| `roadmap-gaps`           | Recommended items that are not covered                                            |

- One evidence row exists for each evidence id. A link table gives its
  capabilities and its position in each Capability Evidence Catalog. The
  Canonical Evidence Record conflict rule becomes a primary-key constraint.
- The order of a list is a position column. `reorder_records` changes it.
- Icons and badges stay in the app. Records store only the slug.
- A `snapshots` table holds the current complete data set as one JSON row
  with its version and `ETag`. Each write replaces it in the same transaction
  as the table changes. The read API serves this row, so that a read costs one
  query and one row.
- An `audit_log` table holds the write history (R24). It is not public.

### Write path

1. `apps/mcp` validates the record against its Zod schema.
2. It reads the current data set, applies the change in memory, and runs the
   data set rules.
3. If a rule fails, it returns the failures and stops.
4. If all rules pass, one D1 batch writes the table rows, the new snapshot
   row, and the audit row. A D1 batch is one transaction.

`validate_dataset` rebuilds the data set from the tables, runs all rules, and
compares the result with the snapshot row. It reports a difference and does
not repair it.

### Validation rules

The rules move from the `*.data.spec.ts` files into `packages/schema`:

- Schema: required fields, enumerations, real calendar dates, a non-empty
  `endedAt` when present, confidence from 1 to 5.
- References: each id that a record names must exist. Examples are skill ids,
  project ids, evidence ids, capability keys, and certification ids.
- Linkage: a Skill Detail Record links only Experience Narratives that declare
  its skill. Skill evidence needs separate, public, capability-compatible,
  non-skill support.
- Publication: each record is public and not sensitive. Professional evidence
  has no organization and no proof URL.
- Public-safety text: the prohibited patterns in
  `public-evidence-safety.test-helpers.ts` apply to the same text fields as
  today. Experience text has no issue-tracker reference.
- Shape limits that are general today stay, for example the word limit on
  compact evidence labels.

Tests that pin the exact reviewed text or the exact list of real records are
removed. The audit log replaces that manual gate (see concern 1).

### App read path

- A data provider in the App Shell requests `/v1/snapshot`, stops the request
  after 2 seconds, and validates the response with the shared schema.
- The provider gives the data set to the pages. The current pure functions,
  for example scoring and skill detail resolution, take the data set as input.
- The fallback snapshot is a build asset that the app loads only on failure.
- The loading state uses Astryx components, as `apps/github.io/AGENTS.md`
  requires.
- The API address is a build-time setting. Local development, tests, and
  Storybook use the synthetic fixtures unless the setting points to an API.

### Release and deployment

- `release-github-io.yml` gets one step before the build: download the
  snapshot, validate it, and put it in the app build input. An error stops the
  release (R14). The snapshot JSON becomes a third release asset (R15).
- A new workflow deploys the backend on a push to `main` that changes
  `apps/api`, `apps/mcp`, `apps/auth`, or `packages/schema`. It runs lint
  and tests, applies `wrangler d1 migrations apply --remote`, and then deploys
  `auth`, `mcp`, and `api`.
- The workflow uses a Cloudflare API token and account id from a protected
  GitHub environment.
- Worker tests use the Cloudflare Vitest integration with a local D1.

### Delivery order

1. `packages/schema` and the three Workers, deployed with an empty database.
2. The one-time import and its equality check (R27, R28).
3. The app change to the API read path, with the data modules removed.
4. The release workflow change for the fallback snapshot.

## How each constraint in the intent is met

| Constraint                          | How it is met                                                                                    |
| ----------------------------------- | ------------------------------------------------------------------------------------------------ |
| Free plans only                     | Workers Free, D1 Free, KV Free. One query for each read (R6, snapshot row). See concerns 3 and 4 |
| `*.workers.dev` address             | All three Workers use it. The design does not use the Cache API or zone features                 |
| Public read, origin-limited         | R5: no key, CORS allowlist                                                                       |
| Owner-only write                    | R17, R20: MCP is the only writer and permits one GitHub login                                    |
| Write safety                        | R21 to R24: rules from the spec tests run on the server before each write                        |
| Site usable when backend is down    | R9, R10, R13: bundled fallback snapshot and a 2 second limit                                     |
| `CONCEPTS.md` vocabulary            | Collections and rules use the glossary terms                                                     |
| Approved spec before new tooling    | This spec lists the new dependencies in concern 7                                                |
| No automatic push, merge, or deploy | Not met as written. The owner selected deploy on merge. See concern 2                            |

## Open questions from the intent

1. Other apps: answered. A configured CORS origin allowlist (R5).
2. Snapshot age: answered in part. The app prefers the API, so the snapshot is
   seen only on failure. Its age is the last release. Carried forward as
   concern 5.
3. Validation: answered. Zod schemas and rules in `packages/schema` (R25).
4. Migration: answered. One-time import through the write validation, then an
   equality check (R27, R28).
5. Data model: answered. Relational tables (R2).
6. Caching: answered. No edge cache. A snapshot row, `ETag`, and
   revalidation (R6).
7. MCP tool shape: answered. Generic record tools (R18).
8. Tests and Storybook: answered. Synthetic fixtures (R26).
9. Backup: answered. D1 Time Travel and a release asset (R15, R16).
10. Repository layout: answered. `apps/api`, `apps/mcp`, `apps/auth`,
    `packages/schema`, with one commit scope each (R31).

## Areas of concern

Each concern has an owner. The owner of this repository is the product owner
and the technical lead.

1. **Review gate is weaker. Owner: product owner.** Tests pin the exact
   reviewed public text today. After this change, the general rules and the
   audit log are the only controls, and a write is public immediately. A
   pattern rule cannot detect each private detail. The owner accepted this.
2. **Deploy on merge conflicts with `AGENTS.md`. Owner: product owner.** The
   root rule says "Do not auto-push, auto-merge, or auto-deploy". The owner
   selected deploy on merge for the Workers. `AGENTS.md` needs a written
   exception before the workflow merges.
3. **Free runtime limits can be too small. Owner: technical lead.** Workers
   Free gives 10 ms of CPU for each request. A secondary source reports a
   limit of 50 D1 queries for each request. A relational write of one record
   with many links, plus data set validation, can exceed these limits. The
   plan must measure this early. This limit is not verified in primary
   documents.
4. **The request quota is shared and not protected. Owner: technical lead.**
   The 100,000 requests each day apply to the account. Heavy read traffic or
   abuse can stop the MCP server until 00:00 UTC. A `*.workers.dev` address
   has no zone rate-limit rules. The site continues from the fallback
   snapshot.
5. **The fallback snapshot has no refresh path. Owner: product owner.** A data
   write does not start a release. During an outage, visitors see data from
   the last release.
6. **Relational storage with generic tools has a high mapping cost. Owner:
   technical lead.** Each collection needs a mapping between the nested record
   and its tables. The snapshot row is a second copy of the data.
   `validate_dataset` detects a difference and does not repair it.
7. **New dependencies and tooling. Owner: technical lead.**
   `apps/github.io/AGENTS.md` requires an approved spec. This spec asks for:
   `zod` (also in the app bundle), `wrangler`, the Cloudflare Agents SDK,
   `@modelcontextprotocol/server`, `@cloudflare/workers-oauth-provider`, and
   the Cloudflare Vitest integration.
8. **Some Cloudflare facts are not confirmed. Owner: technical lead.** The
   documents do not state how to permit only one GitHub login. The design
   infers a login check after sign-in. The documents show two Workers for
   OAuth and MCP and do not confirm other layouts. The MCP and OAuth
   interfaces changed recently, so the plan must read the current documents.
9. **New secrets. Owner: product owner.** GitHub holds a Cloudflare API token.
   The `auth` Worker holds the GitHub OAuth client secret. Each token needs
   the smallest permission set.
10. **Visitors see a loading state. Owner: product owner.** The site renders
    immediately today. With API first, each first page view waits for the API
    for a maximum of 2 seconds. The intent lists a visual design change as a
    non-goal. The loading state is an exception.
11. **Current data can fail the general rules. Owner: technical lead.** Some
    current records pass only through pinned-text approval. The import must
    not weaken a rule to pass. A failed record needs an owner decision.
12. **Commit scope policy must change. Owner: technical lead.**
    `scripts/commit-scope-policy.mjs` and `docs/agents/commit-scopes.md` need
    the scopes `api`, `mcp`, `auth`, and `schema`, and path ownership for the
    new projects.
13. **Manual prerequisites. Owner: product owner.** The owner must create the
    D1 database, the KV namespace, the GitHub OAuth app, the Cloudflare API
    token, and the GitHub environment secrets.
