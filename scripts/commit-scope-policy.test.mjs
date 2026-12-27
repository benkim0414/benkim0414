import assert from 'node:assert/strict';
import test from 'node:test';

import { SCOPES, checkScope } from './commit-scope-policy.mjs';

test('exports the approved scope vocabulary', () => {
  assert.deepEqual(SCOPES, [
    'github.io',
    'github-pages',
    'gh-pages',
    'date-interval',
    'api',
    'mcp',
    'auth',
    'schema',
    'profile',
    'nx',
    'openwiki',
    'openspec',
    'codex',
    'commitizen',
    'commitlint',
    'astryx',
    'deps',
    'deps-dev',
    'release',
    'workflow',
  ]);
});

test('checks ownership in addition to allowed scope syntax', () => {
  assert.ok(
    checkScope({
      subject: 'feat(skills): add search',
      paths: ['apps/github.io/src/app/skills/search.tsx'],
    }).errors.length,
  );
  assert.ok(
    checkScope({
      subject: 'feat(nx): add search',
      paths: ['apps/github.io/src/app/skills/search.tsx'],
    }).errors.length,
  );
  assert.deepEqual(
    checkScope({
      subject: 'feat(github.io): add search',
      paths: ['apps/github.io/src/app/skills/search.tsx'],
    }).errors,
    [],
  );
  assert.deepEqual(
    checkScope({
      subject: 'docs(profile): update introduction',
      paths: ['README.md'],
    }).errors,
    [],
  );
  assert.deepEqual(
    checkScope({
      subject: 'chore(nx): update workspace graph',
      paths: ['nx.json'],
    }).errors,
    [],
  );
  assert.deepEqual(
    checkScope({
      subject: 'chore(openspec): update configuration',
      paths: ['openspec/config.yaml'],
    }).errors,
    [],
  );
});

test('recognizes historical projects, packages, dependencies, and legitimate unscoped cleanup', () => {
  for (const [subject, path] of [
    ['fix(github-pages): repair route', 'apps/github-pages/src/app.tsx'],
    ['fix(gh-pages): repair route', 'apps/gh-pages/src/app.tsx'],
    ['fix(date-interval): handle dates', 'packages/date-interval/src/index.ts'],
    ['chore(deps): update lockfile', 'pnpm-lock.yaml'],
  ])
    assert.deepEqual(checkScope({ subject, paths: [path] }).errors, []);
  assert.deepEqual(
    checkScope({
      subject: 'chore: tidy repository metadata',
      paths: ['.gitignore'],
    }),
    { errors: [], review: [] },
  );
});

test('owns the backend project paths for api, mcp, auth, and schema', () => {
  for (const [subject, path] of [
    ['feat(api): add snapshot route', 'apps/api/src/index.ts'],
    ['feat(mcp): add record tools', 'apps/mcp/src/server.ts'],
    ['feat(auth): add GitHub sign-in', 'apps/auth/src/github.ts'],
    ['feat(schema): add skill record', 'packages/schema/src/records/skill.ts'],
    [
      'chore(github.io): add Cloudflare bootstrap',
      'infra/cloudflare/github-io/main.tf',
    ],
  ])
    assert.deepEqual(checkScope({ subject, paths: [path] }).errors, []);
});

test('rejects a scope that does not own the backend path', () => {
  for (const [subject, path] of [
    ['feat(mcp): add snapshot route', 'apps/api/src/index.ts'],
    ['feat(api): add record tools', 'apps/mcp/src/server.ts'],
    ['feat(schema): add GitHub sign-in', 'apps/auth/src/github.ts'],
    ['feat(auth): add skill record', 'packages/schema/src/records/skill.ts'],
    [
      'chore(api): add Cloudflare bootstrap',
      'infra/cloudflare/github-io/main.tf',
    ],
  ])
    assert.ok(checkScope({ subject, paths: [path] }).errors.length);
});

test('treats backend paths like other owned domains when mixed', () => {
  for (const paths of [
    ['apps/api/src/index.ts', 'apps/mcp/src/server.ts'],
    ['apps/auth/src/index.ts', 'packages/schema/src/collections.ts'],
    ['apps/api/src/index.ts', 'package.json'],
    ['apps/mcp/src/server.ts', 'docs/research/decision.md'],
  ]) {
    const result = checkScope({
      subject: 'feat(api): add backend',
      paths,
    });
    assert.deepEqual(result.errors, []);
    assert.ok(result.review.length);
  }
});

test('keeps app release scripts distinct from Astryx maintenance tooling', () => {
  assert.deepEqual(
    checkScope({
      subject: 'fix(github.io): recover release',
      paths: ['scripts/github-io-release.mjs'],
    }).errors,
    [],
  );
  assert.ok(
    checkScope({
      subject: 'fix(astryx): recover release',
      paths: ['scripts/github-io-release.mjs'],
    }).errors.length,
  );
  assert.deepEqual(
    checkScope({
      subject: 'fix(astryx): validate agent docs',
      paths: ['scripts/check-astryx-agent-docs.mjs'],
    }).errors,
    [],
  );
});

test('surfaces ambiguous docs and mixed ownership for human review', () => {
  assert.ok(
    checkScope({
      subject: 'docs(github.io): document a decision',
      paths: ['docs/research/mixed-domain-study.md'],
    }).review.length,
  );
  assert.ok(
    checkScope({
      subject: 'chore(workflow): update guidance',
      paths: ['AGENTS.md', 'nx.json'],
    }).review.length,
  );
});

test('does not fabricate a single owner for app changes mixed with root or docs', () => {
  for (const paths of [
    ['apps/github.io/src/app.tsx', 'package.json'],
    ['apps/github.io/src/app.tsx', 'docs/research/decision.md'],
  ]) {
    const result = checkScope({
      subject: 'chore(nx): update integration',
      paths,
    });
    assert.deepEqual(result.errors, []);
    assert.ok(result.review.length);
  }
});

test('treats generated OpenWiki and OpenSpec documents by semantic domain', () => {
  for (const [subject, path] of [
    [
      'docs(workflow): document repair operations',
      'openwiki/operations/history-repair.md',
    ],
    [
      'docs(github.io): propose app filtering',
      'openspec/changes/app-filter/proposal.md',
    ],
  ]) {
    const result = checkScope({ subject, paths: [path] });
    assert.deepEqual(result.errors, []);
    assert.ok(result.review.length);
  }
  assert.deepEqual(
    checkScope({
      subject: 'chore(openspec): update configuration',
      paths: ['openspec/config.yaml'],
    }).errors,
    [],
  );
});

test('allows merge subjects and rejects malformed headers', () => {
  assert.deepEqual(checkScope({ subject: 'Merge branch feature', paths: [] }), {
    errors: [],
    review: [],
  });
  assert.ok(
    checkScope({ subject: 'not conventional', paths: [] }).errors.length,
  );
});
