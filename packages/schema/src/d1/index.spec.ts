import { applyD1Migrations, reset } from 'cloudflare:test';
import { beforeEach, describe, expect, it } from 'vitest';

import * as d1 from './index.ts';
import { testDb, testMigrations } from './mappers/test-helpers.ts';

describe('D1 entry point', () => {
  beforeEach(async () => {
    await reset();
    await applyD1Migrations(testDb, testMigrations);
  });

  it('creates one entity table for each collection plus snapshots and audit_log', async () => {
    const result = await testDb
      .prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name",
      )
      .all<{ name: string }>();
    const tableNames = result.results.map((row) => row.name);

    expect(tableNames).toEqual(
      expect.arrayContaining([
        'skills',
        'highlighted_skills',
        'certifications',
        'experiences',
        'projects',
        'skill_details',
        'initiatives',
        'capabilities',
        'evidence',
        'capability_projections',
        'roadmap_nodes',
        'roadmap_gaps',
        'snapshots',
        'audit_log',
      ]),
    );
  });

  it('makes the Canonical Evidence Record id the primary key', async () => {
    const result = await testDb
      .prepare('PRAGMA table_info(evidence)')
      .all<{ name: string; pk: number }>();

    expect(result.results.find((column) => column.name === 'id')?.pk).toBe(1);
  });

  it('declares foreign keys for relations and ordered lists', async () => {
    const result = await testDb
      .prepare('PRAGMA foreign_key_list(experience_skills)')
      .all<{ table: string; from: string; to: string }>();

    expect(result.results).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ table: 'experiences' }),
        expect.objectContaining({ table: 'skills' }),
      ]),
    );
  });

  it('exports the read and write functions', () => {
    expect(typeof d1.readDataset).toBe('function');
    expect(typeof d1.readSnapshot).toBe('function');
    expect(typeof d1.buildUpsertStatements).toBe('function');
    expect(typeof d1.buildDeleteStatements).toBe('function');
    expect(typeof d1.buildReorderStatements).toBe('function');
    expect(typeof d1.buildSnapshotStatement).toBe('function');
    expect(typeof d1.buildAuditStatement).toBe('function');
  });
});
