import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  mkdirSync,
  mkdtempSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { join, resolve } from 'node:path';
import test from 'node:test';

const apiUrl = 'https://api.example.test';

// A copy in the ignored tmp directory still finds the workspace packages, and
// the test does not change a snapshot in the app directory.
function configFixture(t, { snapshot = true } = {}) {
  mkdirSync('tmp', { recursive: true });
  const directory = mkdtempSync(resolve('tmp', 'github-io-build-config-'));
  t.after(() => rmSync(directory, { recursive: true, force: true }));
  const config = join(directory, 'vite.config.ts');
  copyFileSync('apps/github.io/vite.config.ts', config);
  if (snapshot) {
    mkdirSync(join(directory, 'public/data'), { recursive: true });
    writeFileSync(join(directory, 'public/data/snapshot.json'), '{}');
  }

  return config;
}

function loadConfig(config, variables) {
  const env = { ...process.env, ...variables };
  for (const [name, value] of Object.entries(variables)) {
    if (value === undefined) delete env[name];
  }

  return spawnSync(
    process.execPath,
    [
      '--input-type=module',
      '-e',
      `
      import { loadConfigFromFile } from 'vite';
      try {
        const loaded = await loadConfigFromFile({ command: 'build', mode: 'production' }, process.env.CONFIG_PATH);
        process.stdout.write(loaded.config.define.__APP_VERSION__);
      } catch (error) { process.stderr.write(error.message); process.exitCode = 1; }
    `,
    ],
    { encoding: 'utf8', env: { ...env, CONFIG_PATH: config } },
  );
}

test('the production Vite config enforces strict stable SemVer at the build boundary', (t) => {
  const config = configFixture(t);
  for (const [version, valid] of [
    ['1.2.3', true],
    ['0.0.0', true],
    ['01.2.3', false],
    ['1.2.3\n', false],
    ['0.0.0-development', false],
    ['', false],
  ]) {
    const result = loadConfig(config, {
      APP_RELEASE: 'true',
      APP_VERSION: version,
      VITE_DATA_API_URL: apiUrl,
    });
    assert.equal(
      result.status,
      valid ? 0 : 1,
      `APP_VERSION=${JSON.stringify(version)}\n${result.stderr}`,
    );
    if (valid) assert.equal(JSON.parse(result.stdout), version);
    else assert.match(result.stderr, /APP_VERSION must be a stable SemVer/);
  }
});

test('a release build needs an HTTPS address of the data API', (t) => {
  const config = configFixture(t);
  for (const address of [undefined, '', 'http://api.example.test', 'api']) {
    const result = loadConfig(config, {
      APP_RELEASE: 'true',
      APP_VERSION: '1.2.3',
      VITE_DATA_API_URL: address,
    });
    assert.equal(result.status, 1, `VITE_DATA_API_URL=${address}`);
    assert.match(result.stderr, /VITE_DATA_API_URL must be an HTTPS address/);
  }
});

test('a release build needs the fallback snapshot', (t) => {
  const result = loadConfig(configFixture(t, { snapshot: false }), {
    APP_RELEASE: 'true',
    APP_VERSION: '1.2.3',
    VITE_DATA_API_URL: apiUrl,
  });
  assert.equal(result.status, 1);
  assert.match(result.stderr, /public\/data\/snapshot\.json must exist/);
});

test('a development build needs neither the address nor the snapshot', (t) => {
  const result = loadConfig(configFixture(t, { snapshot: false }), {
    APP_RELEASE: undefined,
    APP_VERSION: undefined,
    VITE_DATA_API_URL: undefined,
  });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(JSON.parse(result.stdout), 'dev');
});
