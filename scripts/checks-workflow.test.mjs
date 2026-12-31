import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { test } from 'node:test';

const workflow = await readFile('.github/workflows/checks.yml', 'utf8');
const ruleset = JSON.parse(
  await readFile('.github/rulesets/main.json', 'utf8'),
);
const { scripts } = JSON.parse(await readFile('package.json', 'utf8'));
const rule = (type) => ruleset.rules.find((entry) => entry.type === type);

test('runs on every pull request, because a skipped required check stays pending', () => {
  assert.match(workflow, /^on:\n {2}pull_request:\n\n/m);
  assert.doesNotMatch(
    workflow,
    /pull_request_target|paths(?:-ignore)?:|^ +if:/m,
  );
});

test('has read access only and no secrets', () => {
  assert.match(workflow, /^permissions:\n {2}contents: read\n\n/m);
  assert.equal(workflow.match(/permissions:/g).length, 1);
  assert.match(workflow, /persist-credentials: false/);
  assert.doesNotMatch(workflow, /secrets\.|GITHUB_TOKEN|continue-on-error/);
});

test('uses the repository toolchain with actions pinned by SHA', () => {
  for (const [use] of workflow.matchAll(/uses: .+/g))
    assert.match(use, /^uses: [\w/-]+@[0-9a-f]{40} # v/);
  for (const pattern of [
    /node-version: 24\n/,
    /version: 11\.16\.0\n/,
    /run: pnpm install --frozen-lockfile\n/,
    /run: pnpm check\n/,
  ])
    assert.match(workflow, pattern);
});

test('pnpm check covers lint, tests, and builds of all projects and the repository tests', () => {
  for (const part of [
    'nx run-many -t lint,test,build',
    'pnpm test:commit-scopes',
    'pnpm test:release:github.io',
    'pnpm test:astryx-agents',
    'scripts/backend-deploy-workflow.test.mjs',
    'scripts/checks-workflow.test.mjs',
    '.claude/hooks/verification-gate.test.mjs',
  ])
    assert.ok(scripts.check?.includes(part), `pnpm check must run: ${part}`);
  assert.doesNotMatch(
    scripts.check,
    /\|\||;/,
    'A failed part must stop the check',
  );
});

test('main needs a pull request and the two green checks', () => {
  assert.equal(ruleset.enforcement, 'active');
  assert.deepEqual(ruleset.conditions.ref_name.include, ['~DEFAULT_BRANCH']);
  assert.deepEqual(ruleset.bypass_actors, []);
  assert.ok(rule('deletion') && rule('non_fast_forward'));
  assert.equal(
    rule('pull_request').parameters.required_approving_review_count,
    0,
  );
  assert.deepEqual(
    rule('required_status_checks').parameters.required_status_checks.map(
      ({ context }) => context,
    ),
    ['checks', 'validate'],
  );
  assert.match(
    workflow,
    /^jobs:\n {2}checks:\n/m,
    'The job name is the required check name',
  );
});
