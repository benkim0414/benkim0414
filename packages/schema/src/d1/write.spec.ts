import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections, syntheticDataset } from '../fixtures/dataset.ts';
import type { Experience } from '../records/experience.ts';
import {
  resetDatabase,
  runStatements,
  testDb,
} from './mappers/test-helpers.ts';
import { readDataset, readSnapshot } from './read.ts';
import {
  buildAuditStatement,
  buildDeleteStatements,
  buildReorderStatements,
  buildSnapshotStatement,
  buildSnapshotStatements,
  buildUpsertStatements,
} from './write.ts';

describe('snapshot statements', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('splits a snapshot that exceeds the D1 statement limit', async () => {
    const largeDataset = {
      ...syntheticDataset,
      padding: 'x'.repeat(250_000),
    } as typeof syntheticDataset;
    const statements = buildSnapshotStatements(largeDataset, '"large-etag"');

    expect(statements.length).toBeGreaterThan(1);

    for (const statement of statements) {
      expect(
        new TextEncoder().encode(statement.sql).length,
      ).toBeLessThanOrEqual(100_000);
      await testDb
        .prepare(statement.sql)
        .bind(...statement.params)
        .run();
    }

    const snapshot = await readSnapshot(testDb);
    expect(snapshot?.etag).toBe('"large-etag"');
    expect(snapshot?.data).toBe(JSON.stringify(largeDataset));
    expect(() => buildSnapshotStatement(largeDataset, '"large-etag"')).toThrow(
      /chunk|statement|large/i,
    );
  });
});

describe('snapshot chunks', () => {
  it('never splits a surrogate pair and keeps each chunk small', () => {
    // One leading character moves each emoji across an even chunk boundary.
    const dataset = {
      ...syntheticDataset,
      padding: `x${'\u{1F600}'.repeat(40_000)}`,
    } as typeof syntheticDataset;

    for (const offset of ['', 'x']) {
      const shifted = { ...dataset, offset } as typeof syntheticDataset;
      const chunks = buildSnapshotStatements(shifted, '"etag"').map(
        (statement, index) => String(statement.params[index === 0 ? 2 : 0]),
      );

      expect(chunks.join('')).toBe(JSON.stringify(shifted));
      for (const chunk of chunks) {
        // A lone surrogate does not survive the UTF-8 encoding.
        expect(new TextDecoder().decode(new TextEncoder().encode(chunk))).toBe(
          chunk,
        );
        expect(chunk.length).toBeLessThanOrEqual(16_000);
      }
    }
  });
});

describe('D1 write statements', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  describe('table positions', () => {
    const skill = (id: string) => ({ ...syntheticCollections.skills[0], id });
    const upsert = (id: string, position: number) =>
      runStatements(
        testDb,
        buildUpsertStatements('skills', skill(id), position),
      );
    const positions = async () => {
      const result = await testDb
        .prepare('SELECT id, position FROM skills ORDER BY position, rowid')
        .all<{ id: string; position: number }>();

      return result.results.map((row) => [row.id, row.position]);
    };

    beforeEach(async () => {
      await upsert('a', 0);
      await upsert('b', 1);
      await upsert('c', 2);
    });

    it.each([
      ['inserts at the start', 'new', 0, ['new', 'a', 'b', 'c']],
      ['inserts in the middle', 'new', 1, ['a', 'new', 'b', 'c']],
      ['appends at the end', 'new', 3, ['a', 'b', 'c', 'new']],
      ['moves a record up', 'c', 0, ['c', 'a', 'b']],
      ['moves a record down', 'a', 2, ['b', 'c', 'a']],
      ['replaces a record in place', 'b', 1, ['a', 'b', 'c']],
    ])('%s', async (_name, id, position, expected) => {
      await upsert(id, position);

      await expect(positions()).resolves.toEqual(
        expected.map((expectedId, index) => [expectedId, index]),
      );
    });

    it('closes the gap after a delete', async () => {
      await runStatements(testDb, buildDeleteStatements('skills', 'a'));

      await expect(positions()).resolves.toEqual([
        ['b', 0],
        ['c', 1],
      ]);
    });
  });

  it('upserts a record and its link rows', async () => {
    const record = syntheticCollections.skills[0];

    await runStatements(testDb, buildUpsertStatements('skills', record, 0));
    await runStatements(testDb, buildUpsertStatements('skills', record, 0));

    const dataset = await readDataset(testDb);
    expect(dataset.collections.skills).toStrictEqual([record]);
  });

  it('deletes a record and its link rows', async () => {
    const first = syntheticCollections.skills[0];
    const second = syntheticCollections.skills[1];

    await runStatements(testDb, buildUpsertStatements('skills', first, 0));
    await runStatements(testDb, buildUpsertStatements('skills', second, 1));
    await runStatements(testDb, buildDeleteStatements('skills', first.id));

    const dataset = await readDataset(testDb);
    expect(dataset.collections.skills).toStrictEqual([second]);
  });

  it('reorders records in a collection', async () => {
    const first = syntheticCollections.skills[0];
    const second = syntheticCollections.skills[1];

    await runStatements(testDb, buildUpsertStatements('skills', first, 0));
    await runStatements(testDb, buildUpsertStatements('skills', second, 1));
    await runStatements(
      testDb,
      buildReorderStatements('skills', [second.id, first.id]),
    );

    const dataset = await readDataset(testDb);
    expect(dataset.collections.skills).toStrictEqual([second, first]);
  });

  it('writes and reads the current snapshot row with its raw JSON', async () => {
    await runStatements(testDb, [
      buildSnapshotStatement(syntheticDataset, '"fixture-etag"'),
    ]);

    const snapshot = await readSnapshot(testDb);
    expect(snapshot).toMatchObject({
      version: syntheticDataset.version,
      etag: '"fixture-etag"',
      data: JSON.stringify(syntheticDataset),
    });
  });

  it('writes an audit row with the record before and after', async () => {
    const record = syntheticCollections.skills[0];

    await runStatements(testDb, [
      buildAuditStatement({
        time: '2026-01-02T03:04:05.000Z',
        githubLogin: 'owner',
        tool: 'upsert_record',
        collection: 'skills',
        recordId: record.id,
        recordBefore: null,
        recordAfter: record,
      }),
    ]);

    const result = await testDb
      .prepare('SELECT * FROM audit_log')
      .all<Record<string, unknown>>();

    expect(result.results).toHaveLength(1);
    expect(result.results[0]).toMatchObject({
      time: '2026-01-02T03:04:05.000Z',
      github_login: 'owner',
      tool: 'upsert_record',
      collection: 'skills',
      record_id: record.id,
      record_before: null,
      record_after: JSON.stringify(record),
    });
  });

  it('applies table, snapshot, and audit statements in one D1 batch', async () => {
    const record = syntheticCollections.skills[0];
    const statements = [
      ...buildUpsertStatements('skills', record, 0),
      buildSnapshotStatement(syntheticDataset, '"batch-etag"'),
      buildAuditStatement({
        time: '2026-01-02T03:04:05.000Z',
        githubLogin: 'owner',
        tool: 'upsert_record',
        collection: 'skills',
        recordId: record.id,
        recordBefore: null,
        recordAfter: record,
      }),
    ];

    const results = await testDb.batch(
      statements.map((statement) =>
        testDb.prepare(statement.sql).bind(...statement.params),
      ),
    );

    expect(results.every((result) => result.success)).toBe(true);

    const dataset = await readDataset(testDb);
    const snapshot = await readSnapshot(testDb);
    const audit = await testDb
      .prepare('SELECT * FROM audit_log')
      .all<Record<string, unknown>>();

    expect(dataset.collections.skills).toStrictEqual([record]);
    expect(snapshot?.etag).toBe('"batch-etag"');
    expect(audit.results).toHaveLength(1);
  });

  it('splits link-row inserts to at most 100 bound parameters', async () => {
    const record: Experience = {
      id: 'experience-load',
      kind: 'personal',
      title: 'Load test',
      summary: 'Exercises statement splitting.',
      narrative: Array.from({ length: 40 }, (_, index) => `Narrative ${index}`),
      skillIds: [],
      projectIds: [],
      capabilityKeys: [],
      technologies: Array.from(
        { length: 40 },
        (_, index) => `Technology ${index}`,
      ),
      isPublic: true,
    };

    const statements = buildUpsertStatements('experiences', record, 0);

    expect(statements.length).toBeGreaterThan(1);
    for (const statement of statements) {
      expect(statement.params.length).toBeLessThanOrEqual(100);
    }

    await runStatements(testDb, statements);
    await runStatements(testDb, statements);
    const dataset = await readDataset(testDb);
    expect(dataset.collections.experiences).toStrictEqual([record]);
  });
});
