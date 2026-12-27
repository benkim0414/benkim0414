import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const workflow = await readFile('.github/workflows/deploy-backend.yml', 'utf8');
const step = (name) => {
  const body = workflow.split(`      - name: ${name}\n`)[1];
  assert.ok(body, `Missing workflow step: ${name}`);
  return body.split(/\n      - (?:name:|uses:)/)[0];
};

test('deploys only pushes to main that change the backend projects', () => {
  assert.match(
    workflow,
    /on:\n  push:\n    branches: \[main\]\n    paths:\n      - 'apps\/api\/\*\*'\n      - 'apps\/mcp\/\*\*'\n      - 'apps\/auth\/\*\*'\n      - 'packages\/schema\/\*\*'/,
  );
  assert.doesNotMatch(workflow, /pull_request/);
});

test('uses the protected environment and the repository toolchain', () => {
  for (const pattern of [
    /permissions:\n  contents: read/,
    /environment: production\b/,
    /actions\/checkout@[0-9a-f]{40}/,
    /persist-credentials: false/,
    /actions\/setup-node@[0-9a-f]{40}/,
    /node-version: 24/,
    /pnpm\/action-setup@[0-9a-f]{40}/,
    /version: 11\.16\.0/,
    /pnpm install --frozen-lockfile/,
  ])
    assert.match(workflow, pattern);
  assert.doesNotMatch(workflow, /--force/);
});

test('runs lint and tests for schema, api, auth, and mcp', () => {
  for (const project of ['schema', 'api', 'auth', 'mcp']) {
    assert.match(
      workflow,
      new RegExp(`pnpm nx lint ${project}(?:\\s|$)`),
      `Missing lint for ${project}`,
    );
    assert.match(
      workflow,
      new RegExp(`pnpm nx test ${project}(?:\\s|$)`),
      `Missing tests for ${project}`,
    );
  }
});

test('uses Cloudflare credentials only for migrations and deploys', () => {
  for (const name of [
    'Apply D1 migrations',
    'Deploy auth Worker',
    'Deploy mcp Worker',
    'Deploy api Worker',
  ]) {
    assert.match(
      step(name),
      /CLOUDFLARE_API_TOKEN: \$\{\{ secrets\.CLOUDFLARE_API_TOKEN \}\}/,
    );
    assert.match(
      step(name),
      /CLOUDFLARE_ACCOUNT_ID: \$\{\{ secrets\.CLOUDFLARE_ACCOUNT_ID \}\}/,
    );
  }
  assert.equal(
    workflow.match(/CLOUDFLARE_API_TOKEN:/g)?.length,
    4,
    'The API token must not leak into install, lint, or test steps',
  );
});

test('applies D1 migrations before deploying auth, mcp, then api (R29)', () => {
  assert.match(
    step('Apply D1 migrations'),
    /wrangler d1 migrations apply portfolio-data --remote/,
  );

  const migrationsAt = workflow.indexOf('wrangler d1 migrations apply');
  const authAt = workflow.indexOf(
    'wrangler deploy --config apps/auth/wrangler.jsonc',
  );
  const mcpAt = workflow.indexOf(
    'wrangler deploy --config apps/mcp/wrangler.jsonc',
  );
  const apiAt = workflow.indexOf(
    'wrangler deploy --config apps/api/wrangler.jsonc',
  );

  assert.ok(migrationsAt >= 0, 'Missing the D1 migrations step');
  assert.ok(
    authAt > migrationsAt,
    'Migrations must run before the auth deploy',
  );
  assert.ok(
    mcpAt > authAt,
    'The auth Worker must deploy before the mcp Worker',
  );
  assert.ok(apiAt > mcpAt, 'The mcp Worker must deploy before the api Worker');
});
