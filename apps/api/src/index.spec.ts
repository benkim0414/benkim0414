import { applyD1Migrations, reset, type D1Migration } from 'cloudflare:test';
import { env, exports } from 'cloudflare:workers';
import { beforeEach, describe, expect, it } from 'vitest';

import {
  collectionNames,
  getCollectionDefinition,
  type Dataset,
} from '@benkim0414/schema';
import { buildSnapshotStatement } from '@benkim0414/schema/d1';
import { syntheticDataset } from '@benkim0414/schema/fixtures';

const siteOrigin = 'https://benkim0414.github.io';
const missingSnapshotEtag = '"missing-snapshot"';

type WorkerD1Database = Parameters<typeof applyD1Migrations>[0];

interface TestBindings {
  readonly DB: WorkerD1Database;
  readonly TEST_MIGRATIONS: D1Migration[];
  readonly CORS_ALLOWED_ORIGINS?: string;
}

const testEnv = env as unknown as TestBindings;

type ApiRequestInit = {
  readonly method?: string;
  readonly headers?: Record<string, string>;
};

async function request(path: string, init?: ApiRequestInit): Promise<Response> {
  return exports.default.fetch(`https://api.test${path}`, init);
}

async function writeSnapshot(dataset: Dataset, etag: string): Promise<void> {
  const statement = buildSnapshotStatement(dataset, etag);
  await testEnv.DB.prepare(statement.sql)
    .bind(...statement.params)
    .run();
}

async function writeRawSnapshot(options: {
  readonly version: number;
  readonly etag: string;
  readonly data: string;
}): Promise<void> {
  await testEnv.DB.prepare(
    `INSERT INTO snapshots (id, version, etag, data) VALUES (1, ?, ?, ?)
     ON CONFLICT(id) DO UPDATE SET
       version = excluded.version,
       etag = excluded.etag,
       data = excluded.data`,
  )
    .bind(options.version, options.etag, options.data)
    .run();
}

beforeEach(async () => {
  await reset();
  await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);
  await writeSnapshot(syntheticDataset, '"snapshot-v1"');
});

describe('GET /v1/snapshot', () => {
  it('returns the stored snapshot text with its data set version', async () => {
    const storedText = `${JSON.stringify(syntheticDataset, null, 2)}\n`;
    await writeRawSnapshot({
      version: syntheticDataset.version,
      etag: '"raw-snapshot"',
      data: storedText,
    });

    const response = await request('/v1/snapshot');

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toContain('application/json');
    expect(response.headers.get('ETag')).toBe('"raw-snapshot"');
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
    expect(await response.text()).toBe(storedText);
    expect(JSON.parse(storedText).version).toBe(syntheticDataset.version);
  });

  it('returns new data after a successful write updates the snapshot row', async () => {
    const firstResponse = await request('/v1/snapshot');
    const firstEtag = firstResponse.headers.get('ETag');
    expect(firstEtag).toBe('"snapshot-v1"');

    const changedDataset: Dataset = {
      ...syntheticDataset,
      collections: {
        ...syntheticDataset.collections,
        skills: [
          {
            ...syntheticDataset.collections.skills[0],
            name: 'TypeScript Updated',
          },
          syntheticDataset.collections.skills[1],
        ],
      },
    };
    await writeSnapshot(changedDataset, '"snapshot-v2"');

    const response = await request('/v1/snapshot');
    expect(response.status).toBe(200);
    expect(response.headers.get('ETag')).toBe('"snapshot-v2"');
    await expect(response.json()).resolves.toStrictEqual(changedDataset);

    const staleResponse = await request('/v1/snapshot', {
      headers: { 'If-None-Match': firstEtag as string },
    });
    expect(staleResponse.status).toBe(200);
    await expect(staleResponse.json()).resolves.toStrictEqual(changedDataset);
  });

  it('returns 404 when no snapshot row exists', async () => {
    await reset();
    await applyD1Migrations(testEnv.DB, testEnv.TEST_MIGRATIONS);

    const response = await request('/v1/snapshot');

    expect(response.status).toBe(404);
    expect(response.headers.get('ETag')).toBe(missingSnapshotEtag);
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
  });
});

describe('GET /v1/{collection}', () => {
  for (const collection of collectionNames) {
    it(`returns the complete ${collection} collection`, async () => {
      const response = await request(`/v1/${collection}`);

      expect(response.status).toBe(200);
      expect(response.headers.get('ETag')).toBe('"snapshot-v1"');
      expect(response.headers.get('Cache-Control')).toBe('no-cache');
      await expect(response.json()).resolves.toStrictEqual(
        syntheticDataset.collections[collection],
      );
    });
  }

  it('returns 404 for an unknown collection', async () => {
    const response = await request('/v1/unknown-collection');

    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
  });
});

describe('GET /v1/{collection}/{id}', () => {
  for (const collection of collectionNames) {
    it(`returns one ${collection} record by its id field`, async () => {
      const definition = getCollectionDefinition(collection);
      const records = syntheticDataset.collections[
        collection
      ] as readonly Record<string, unknown>[];
      const record = records[0];
      const id = record[definition.idField];

      const response = await request(
        `/v1/${collection}/${encodeURIComponent(String(id))}`,
      );

      expect(response.status).toBe(200);
      expect(response.headers.get('ETag')).toBe('"snapshot-v1"');
      await expect(response.json()).resolves.toStrictEqual(record);
    });
  }

  it('returns 404 for an unknown record id', async () => {
    const response = await request('/v1/skills/not-a-skill');

    expect(response.status).toBe(404);
    expect(response.headers.get('Cache-Control')).toBe('no-cache');
  });
});

describe('ETag and conditional reads', () => {
  const paths = ['/v1/snapshot', '/v1/skills', '/v1/skills/typescript'];

  for (const path of paths) {
    it(`returns an ETag and Cache-Control for ${path}`, async () => {
      const response = await request(path);

      expect(response.status).toBe(200);
      expect(response.headers.get('ETag')).toBe('"snapshot-v1"');
      expect(response.headers.get('Cache-Control')).toBe('no-cache');
    });

    it(`returns an empty 304 when If-None-Match matches for ${path}`, async () => {
      const response = await request(path, {
        headers: {
          Origin: siteOrigin,
          'If-None-Match': '"snapshot-v1"',
        },
      });

      expect(response.status).toBe(304);
      expect(await response.text()).toBe('');
      expect(response.headers.get('ETag')).toBe('"snapshot-v1"');
      expect(response.headers.get('Cache-Control')).toBe('no-cache');
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
        siteOrigin,
      );
    });
  }

  it('returns 200 when If-None-Match is stale', async () => {
    const response = await request('/v1/snapshot', {
      headers: { 'If-None-Match': '"stale-etag"' },
    });

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toStrictEqual(syntheticDataset);
  });

  it('uses weak comparison and accepts an ETag list', async () => {
    const response = await request('/v1/snapshot', {
      headers: {
        'If-None-Match': '"another-etag", W/"snapshot-v1"',
      },
    });

    expect(response.status).toBe(304);
  });

  it('returns 304 for a matching wildcard', async () => {
    const response = await request('/v1/snapshot', {
      headers: { 'If-None-Match': '*' },
    });

    expect(response.status).toBe(304);
  });
});

describe('CORS allowlist', () => {
  it('sends CORS headers for the configured site origin', async () => {
    const response = await request('/v1/snapshot', {
      headers: { Origin: siteOrigin },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
      siteOrigin,
    );
    expect(response.headers.get('Vary')).toBe('Origin');
  });

  it('sends no CORS headers for an unlisted origin', async () => {
    const response = await request('/v1/snapshot', {
      headers: { Origin: 'https://unlisted.test' },
    });

    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(response.headers.get('Vary')).toBeNull();
  });

  it('lets a server-side client read without an Origin header', async () => {
    const response = await request('/v1/snapshot');

    expect(response.status).toBe(200);
    expect(response.headers.get('Access-Control-Allow-Origin')).toBeNull();
    await expect(response.json()).resolves.toStrictEqual(syntheticDataset);
  });
});

describe('read-only route surface', () => {
  for (const method of ['POST', 'PUT', 'PATCH', 'DELETE']) {
    it(`returns 405 for ${method} on a read route`, async () => {
      const response = await request('/v1/snapshot', {
        method,
        headers: { Origin: siteOrigin },
      });

      expect(response.status).toBe(405);
      expect(response.headers.get('Allow')).toBe('GET, HEAD, OPTIONS');
      expect(response.headers.get('ETag')).toBeTruthy();
      expect(response.headers.get('Cache-Control')).toBe('no-cache');
      expect(response.headers.get('Access-Control-Allow-Origin')).toBe(
        siteOrigin,
      );
      await expect(response.text()).resolves.toBe('Method Not Allowed');
    });
  }

  it('returns 405 for a write method on a record route', async () => {
    const response = await request('/v1/skills/typescript', {
      method: 'POST',
    });

    expect(response.status).toBe(405);
  });

  it('returns 404 for a path outside the read API', async () => {
    const response = await request('/not-the-api');

    expect(response.status).toBe(404);
  });
});
