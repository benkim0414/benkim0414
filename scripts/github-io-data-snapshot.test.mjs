import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import test from 'node:test';

import { syntheticDataset } from '../packages/schema/src/fixtures/dataset.ts';

const script = resolve('scripts/github-io-data-snapshot.mjs');
const snapshotPath = 'apps/github.io/public/data/snapshot.json';

async function serve(t, { status = 200, body }) {
  const paths = [];
  const server = createServer((request, response) => {
    paths.push(request.url);
    response.writeHead(status, { 'content-type': 'application/json' });
    response.end(body);
  });
  server.listen(0, '127.0.0.1');
  await once(server, 'listening');
  t.after(() => server.close());

  return { paths, url: `http://127.0.0.1:${server.address().port}` };
}

async function run(t, apiUrl, { previous } = {}) {
  const cwd = mkdtempSync(join(tmpdir(), 'github-io-snapshot-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const output = join(cwd, snapshotPath);
  if (previous !== undefined) {
    mkdirSync(dirname(output), { recursive: true });
    writeFileSync(output, previous);
  }
  const env = { ...process.env, DATA_API_URL: apiUrl };
  if (apiUrl === undefined) delete env.DATA_API_URL;
  const child = spawn(process.execPath, [script], { cwd, env });
  let stderr = '';
  child.stderr.on('data', (chunk) => (stderr += chunk));
  child.stdout.resume();
  const [status] = await once(child, 'close');

  return { output, status, stderr };
}

test('downloads, validates, and writes the fallback snapshot', async (t) => {
  const api = await serve(t, { body: JSON.stringify(syntheticDataset) });
  const result = await run(t, `${api.url}/`);

  assert.equal(result.status, 0, result.stderr);
  assert.deepEqual(api.paths, ['/v1/snapshot']);
  assert.deepEqual(
    JSON.parse(readFileSync(result.output, 'utf8')),
    syntheticDataset,
  );
});

const [skill, ...otherSkills] = syntheticDataset.collections.skills;

for (const [name, response, message] of [
  ['an error status', { status: 503, body: '{}' }, /status 503/],
  ['a body that is not JSON', { body: '<html>' }, /not valid JSON/],
  ['a body with a wrong shape', { body: '{"version":1}' }, /schema/],
  [
    'a record that breaks a data set rule',
    {
      body: JSON.stringify({
        ...syntheticDataset,
        collections: {
          ...syntheticDataset.collections,
          skills: [skill, skill, ...otherSkills],
        },
      }),
    },
    new RegExp(skill.id),
  ],
]) {
  test(`stops and keeps no snapshot after ${name}`, async (t) => {
    const api = await serve(t, response);
    const result = await run(t, api.url, { previous: 'old snapshot' });

    assert.equal(result.status, 1);
    assert.match(result.stderr, message);
    assert.ok(!existsSync(result.output), 'An old snapshot must not stay');
  });
}

test('stops when the API does not answer', async (t) => {
  const result = await run(t, 'http://127.0.0.1:1');

  assert.equal(result.status, 1);
  assert.match(result.stderr, /127\.0\.0\.1:1\/v1\/snapshot/);
  assert.ok(!existsSync(result.output));
});

test('stops when the API address is missing', async (t) => {
  for (const apiUrl of [undefined, '']) {
    const result = await run(t, apiUrl);

    assert.equal(result.status, 1);
    assert.match(result.stderr, /DATA_API_URL/);
  }
});
