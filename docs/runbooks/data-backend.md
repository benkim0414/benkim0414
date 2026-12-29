# Data backend runbook

This runbook covers the owner gate for PR 1 and the D1 restore path for the
`api`, `mcp`, and `auth` Workers. The commands act on remote Cloudflare
resources. Run them only after the owner approves the step. The deploy workflow
is `.github/workflows/deploy-backend.yml`.

Set the Worker addresses for the commands below. Replace `<account-subdomain>`
with the account's `workers.dev` subdomain:

```bash
export DATA_API_URL="https://api.<account-subdomain>.workers.dev"
export MCP_URL="https://mcp.<account-subdomain>.workers.dev/mcp"
export AUTH_URL="https://auth.<account-subdomain>.workers.dev"
```

## 1. Create the Cloudflare and GitHub prerequisites (concern 13)

### D1 database

Create the database and copy its id into both Worker configurations:

```bash
pnpm exec wrangler d1 create portfolio-data
```

Set `database_id` to the returned id in these files, replacing the placeholder:

- `apps/api/wrangler.jsonc`
- `apps/mcp/wrangler.jsonc`

Both files must keep `database_name` as `portfolio-data` and use the same id.
The `apps/api` configuration owns the migration directory
`../../packages/schema/migrations`.

### KV namespace

Create the namespace used for OAuth grants:

```bash
pnpm exec wrangler kv namespace create OAUTH_KV
```

Put the returned namespace id in `apps/auth/wrangler.jsonc` as
`kv_namespaces[0].id` for the `OAUTH_KV` binding.

### GitHub OAuth app

Create a GitHub OAuth app for the owner account with these values:

- Homepage URL: `https://benkim0414.github.io`
- Authorization callback URL: `https://auth.<account-subdomain>.workers.dev/callback`

The callback is the `auth` Worker's `/callback` route. If `GITHUB_REDIRECT_URI`
is set on the Worker, it must be this same URL. Keep the client secret out of
the repository.

### Worker variables and secrets

Set the auth Worker secret from the OAuth app:

```bash
pnpm exec wrangler secret put GITHUB_CLIENT_SECRET --config apps/auth/wrangler.jsonc
```

Set the non-secret values in the Wrangler files:

| Worker | Name                   | Value                                             |
| ------ | ---------------------- | ------------------------------------------------- |
| `auth` | `GITHUB_CLIENT_ID`     | The GitHub OAuth app client id                    |
| `auth` | `ALLOWED_GITHUB_LOGIN` | `benkim0414`                                      |
| `auth` | `MCP_RESOURCE`         | `https://mcp.<account-subdomain>.workers.dev/mcp` |
| `mcp`  | `MCP_SERVER_URL`       | The same value as `auth` `MCP_RESOURCE`           |
| `mcp`  | `AUTH_SERVER_URL`      | `https://auth.<account-subdomain>.workers.dev`    |
| `api`  | `CORS_ALLOWED_ORIGINS` | Include `https://benkim0414.github.io`            |

`MCP_RESOURCE` and `MCP_SERVER_URL` must match exactly. `AUTH_SERVER_URL` is
the authorization server origin. The `mcp` Worker reaches `auth` through its
`AUTH` service binding, so no shared bearer token is needed.

### Protected GitHub environment

In the repository settings, create the `production` Environment. Add a required
reviewer and restrict deployments to `main`. Then set its secrets:

```bash
gh secret set CLOUDFLARE_API_TOKEN --env production
gh secret set CLOUDFLARE_ACCOUNT_ID --env production
```

Use a Cloudflare API token with only the permissions needed to apply D1
migrations and deploy Workers for this account. The workflow reads these values
from the protected `production` Environment. Do not add them to a workflow file or
a local `.env` file.

## 2. Merge PR 1

Merge PR 1 only after the resources and secrets above exist. The merge starts
`Deploy backend` for the backend paths. The workflow runs lint and tests, then
`wrangler d1 migrations apply --remote`, then deploys `auth`, `mcp`, and `api`.
Wait for the workflow to pass and check each Worker's deployment in the
Cloudflare dashboard.

## 3. Build and apply the one-time import

This import is complete. The app no longer contains the data modules or the
export and verification tests. To repeat a step of this section or of section 4,
use a separate worktree at commit `6ebb2d0`, which is the last commit that
contains them.

From the repository root, export the module data set and render the import SQL:

```bash
(cd apps/github.io && SEED_OUT=1 pnpm exec vitest run src/migration/seed.spec.ts)
node packages/schema/scripts/build-import-sql.ts tmp/data-backend/seed.json --out tmp/data-backend/import.sql
```

The export is `tmp/data-backend/seed.json`. The SQL script validates the data
set with the shared rules before it writes `tmp/data-backend/import.sql`. If it
reports violations, stop and resolve the records. Do not weaken a rule.

Apply the SQL to the remote D1 database after the migration has run:

```bash
pnpm exec wrangler d1 execute portfolio-data --remote \
  --file tmp/data-backend/import.sql \
  --config apps/api/wrangler.jsonc
```

The import writes the entity rows and the current snapshot row. Run it once
against the migrated, empty database, not as a routine data-edit path. A rerun
against populated tables fails on existing primary keys.

## 4. Verify the import (R28)

Run the equality check against the deployed API:

```bash
(cd apps/github.io && DATA_API_URL="$DATA_API_URL" pnpm exec vitest run src/migration/verify-import.spec.ts)
```

The test passes only when `/v1/snapshot` equals the module data set. The last
check passed before PR 2 removed the modules. After the first MCP write that
changes a record, a difference is correct.

## 5. Check MCP writes and CPU time (concern 3)

Connect an MCP client to `MCP_URL` and sign in with the allowed GitHub account.
Then:

1. Call `upsert_record` for a valid skill change. Confirm that the next API read
   returns the change and that `list_audit_log` contains the write.
2. Call `upsert_record` with a record that breaks a public-safety rule. Confirm
   that the tool returns the failed rule with the record id and field, and that
   the rejected write changes neither the snapshot nor the audit log.
3. In the Cloudflare dashboard, measure CPU time for the `mcp` Worker during
   the valid write and for the `api` Worker during a snapshot read.

The free plan allows 10 ms CPU per request. If a write exceeds the limit, stop
for an owner decision. Do not reduce validation to make the write fit.

## 6. Set the repository variable

Set the API address used by later verification and the app work:

```bash
gh variable set DATA_API_URL --body "$DATA_API_URL"
```

## Fallback snapshot in a release (R13, R14, R15)

The site loads `/v1/snapshot` from the API. If the API does not give a valid data
set in 2 seconds, the site loads `/data/snapshot.json` from its own origin.

`Release github.io` makes this file for each new release:

1. `scripts/github-io-data-snapshot.mjs` downloads the snapshot from the
   repository variable `DATA_API_URL` and validates it with the shared rules.
2. The release build includes the file and the API address. The build stops if
   one of them is missing.
3. The workflow takes `data/snapshot.json` from the release archive and attaches
   it to the GitHub Release as `snapshot.json`.

If the download fails or the snapshot is not valid, the release stops before the
build. Correct the API or the record, then run the workflow again. A recovery run
uses the saved archive and does not download a new snapshot.

A data change does not start a release. The live site shows the change after a
reload, but the fallback snapshot stays at the data of the last release.

To make a release build locally:

```bash
DATA_API_URL="$DATA_API_URL" node scripts/github-io-data-snapshot.mjs
APP_RELEASE=true APP_VERSION=0.0.0 VITE_DATA_API_URL="$DATA_API_URL" \
  pnpm nx build github.io --skip-nx-cache
```

Git ignores `apps/github.io/public/data/`. Without `VITE_DATA_API_URL`, local
development and tests use the synthetic data set of `packages/schema`.

### Restore records from a release asset

Use this when the mistake is older than the 7 days of Time Travel. Download
`snapshot.json` from a GitHub Release, compare it with the current snapshot, and
correct each record through the MCP tools.

## Restore D1 with Time Travel (R16)

D1 Time Travel is the restore path for a recent bad import or write. The free
plan keeps 7 days of history. A restore rewinds the complete database, including
the entity tables, the `snapshots` row, and the `audit_log` table. Writes and
audit entries after the restore point are lost, and the next API read returns
the restored snapshot and `ETag`. There is no per-record undo.

### Find a restore point

Get the current bookmark or the bookmark for a time before the bad write:

```bash
pnpm exec wrangler d1 time-travel info portfolio-data \
  --config apps/api/wrangler.jsonc
pnpm exec wrangler d1 time-travel info portfolio-data \
  --timestamp 2026-12-26T15:30:00Z \
  --config apps/api/wrangler.jsonc
```

`--timestamp` accepts a Unix seconds value or an RFC3339 timestamp. Keep the
returned bookmark. Choose a time just before the mistake and within the 7-day
window.

### Restore

Restore with either the bookmark or the timestamp:

```bash
pnpm exec wrangler d1 time-travel restore portfolio-data \
  --bookmark <bookmark> \
  --config apps/api/wrangler.jsonc

pnpm exec wrangler d1 time-travel restore portfolio-data \
  --timestamp 2026-12-26T15:30:00Z \
  --config apps/api/wrangler.jsonc
```

Treat this as a destructive operation. Announce the restore point and get owner
approval before running it.

### Verify after the restore

1. Confirm the database bookmark:

   ```bash
   pnpm exec wrangler d1 time-travel info portfolio-data \
     --config apps/api/wrangler.jsonc
   ```

2. Read the public snapshot and check its version and collections:

   ```bash
   curl --fail --silent "$DATA_API_URL/v1/snapshot" \
     | jq '{version, collections: (.collections | keys)}'
   ```

   Confirm that the bad record or write is absent and expected records remain.

3. Through the MCP client, run `validate_dataset` and `list_audit_log`.
   `validate_dataset` must report no difference between the tables and the
   restored snapshot. The audit log must end at the expected write for the
   restore point.
4. If the restore point is the initial import, rerun the import equality check
   from the worktree at commit `6ebb2d0`:

   ```bash
   (cd apps/github.io && DATA_API_URL="$DATA_API_URL" pnpm exec vitest run src/migration/verify-import.spec.ts)
   ```

After verification, make any needed correction through the MCP tools so that
the new write receives a fresh audit entry.
