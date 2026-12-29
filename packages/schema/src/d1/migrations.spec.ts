import { applyD1Migrations, reset } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';

import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import type { Evidence } from '../records/evidence.ts';
import {
  runStatements,
  testDb,
  testMigrations,
} from './mappers/test-helpers.ts';
import { buildSnapshotStatement } from './write.ts';

const proofUrl = 'https://example.test/certificate.pdf';

const readProofUrls = async () => {
  const result = await testDb
    .prepare('SELECT id, proof_url FROM evidence ORDER BY position')
    .all<{ id: string; proof_url: string | null }>();

  return result.results;
};

describe('0002 evidence proof URL migration', () => {
  beforeEach(async () => {
    await reset();
    await applyD1Migrations(testDb, testMigrations.slice(0, 1));
  });

  it('backfills proof URLs from the snapshot row', async () => {
    const [withoutProof, withProof] = syntheticDataset.collections.evidence;
    const evidence: Evidence[] = [withoutProof, { ...withProof, proofUrl }];
    const dataset: Dataset = {
      ...syntheticDataset,
      collections: { ...syntheticDataset.collections, evidence },
    };

    // The 0001 schema has no proof_url column, so these rows model the lost data.
    await runStatements(testDb, [
      ...evidence.map((record, position) => ({
        sql: 'INSERT INTO evidence (id, position, title, type, summary, is_public, strength) VALUES (?, ?, ?, ?, ?, ?, ?)',
        params: [
          record.id,
          position,
          record.title,
          record.type,
          record.summary,
          1,
          record.strength,
        ],
      })),
      buildSnapshotStatement(dataset, '"seed-etag"'),
    ]);

    await applyD1Migrations(testDb, testMigrations);

    await expect(readProofUrls()).resolves.toEqual([
      { id: withoutProof.id, proof_url: null },
      { id: withProof.id, proof_url: proofUrl },
    ]);
  });

  it('applies to an empty database', async () => {
    await applyD1Migrations(testDb, testMigrations);

    await expect(readProofUrls()).resolves.toEqual([]);
  });
});
