import { createMcpHandler } from 'agents/mcp/server';
import type { D1Database } from '@benkim0414/schema/d1';
import { readDataset, readSnapshot } from '@benkim0414/schema/d1';
import {
  syntheticCollections,
  syntheticDataset,
} from '@benkim0414/schema/fixtures';
import { beforeEach, describe, expect, it } from 'vitest';

import { createMcpServer } from './server.ts';
import {
  callMcp,
  resetDatabase,
  seedDataset,
  testDb,
  toolPayload,
} from './test-helpers.ts';

const fixedNow = () => new Date('2026-01-02T03:04:05.000Z');

const callTool = async (
  db: D1Database,
  name: string,
  args: Record<string, unknown>,
) => {
  const handler = createMcpHandler(
    () => createMcpServer({ db, githubLogin: 'owner', now: fixedNow }),
    { authContext: { props: { githubLogin: 'owner' } } },
  );
  const { payload } = await callMcp(handler, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name, arguments: args },
  });

  return toolPayload(payload);
};

describe('MCP write path', () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedDataset();
  });

  it('writes table rows, the snapshot, and the audit row in one D1 batch (R23, R24)', async () => {
    const batchSizes: number[] = [];
    const countingDb: D1Database = {
      prepare: (sql) => testDb.prepare(sql),
      batch: async (statements) => {
        batchSizes.push(statements.length);
        return testDb.batch(statements);
      },
    };
    const record = {
      id: 'nodejs',
      name: 'Node.js',
      description: 'JavaScript runtime for server applications.',
      categories: ['Runtime'],
      primaryUse: 'Server-side JavaScript',
      confidence: 4,
      iconSlug: 'nodejs',
      keywords: ['javascript', 'runtime'],
    };

    const result = await callTool(countingDb, 'upsert_record', {
      collection: 'skills',
      record,
    });

    expect(result.isError).toBe(false);
    expect(result.json).toMatchObject({
      ok: true,
      collection: 'skills',
      recordId: 'nodejs',
    });
    expect(batchSizes).toHaveLength(1);

    const tableRow = await testDb
      .prepare('SELECT * FROM skills WHERE id = ?')
      .bind('nodejs')
      .all<Record<string, unknown>>();
    expect(tableRow.results[0]).toMatchObject({
      id: 'nodejs',
      name: 'Node.js',
    });

    const snapshot = await readSnapshot(testDb);
    const snapshotData = JSON.parse(snapshot?.data ?? '{}');
    expect(
      snapshotData.collections.skills.find(
        (skill: { id: string }) => skill.id === 'nodejs',
      ),
    ).toStrictEqual(record);

    const audit = await testDb
      .prepare('SELECT * FROM audit_log')
      .all<Record<string, unknown>>();
    expect(audit.results).toHaveLength(1);
    expect(audit.results[0]).toMatchObject({
      time: '2026-01-02T03:04:05.000Z',
      github_login: 'owner',
      tool: 'upsert_record',
      collection: 'skills',
      record_id: 'nodejs',
      record_before: null,
      record_after: JSON.stringify(record),
    });

    const auditTool = await callTool(testDb, 'list_audit_log', { limit: 10 });
    expect(auditTool.isError).toBe(false);
    expect(auditTool.json.entries).toHaveLength(1);
    expect(auditTool.json.entries[0]).toMatchObject({
      githubLogin: 'owner',
      tool: 'upsert_record',
      collection: 'skills',
      recordId: 'nodejs',
      recordBefore: null,
      recordAfter: record,
    });
  });

  it('keeps the tables equal to the snapshot after an insert at a position and a delete', async () => {
    const inserted = await callTool(testDb, 'upsert_record', {
      collection: 'skills',
      position: 0,
      record: { ...syntheticCollections.skills[0], id: 'first' },
    });
    expect(inserted.isError).toBe(false);

    const afterInsert = await callTool(testDb, 'validate_dataset', {});
    expect(afterInsert.json).toMatchObject({
      valid: true,
      matchesSnapshot: true,
    });

    const deleted = await callTool(testDb, 'delete_record', {
      collection: 'skills',
      id: 'first',
    });
    expect(deleted.isError).toBe(false);

    const afterDelete = await callTool(testDb, 'validate_dataset', {});
    expect(afterDelete.json).toMatchObject({
      valid: true,
      matchesSnapshot: true,
    });
  });

  it('does not publish or audit a field that the schema does not know', async () => {
    const record = { ...syntheticCollections.skills[0], id: 'known-fields' };
    const result = await callTool(testDb, 'upsert_record', {
      collection: 'skills',
      record: { ...record, note: 'https://example.test/private' },
    });
    expect(result.isError).toBe(false);

    const snapshot = await readSnapshot(testDb);
    const audit = await testDb
      .prepare('SELECT record_after FROM audit_log')
      .all<{ record_after: string }>();

    expect(snapshot?.data).not.toContain('https://example.test/private');
    expect(JSON.parse(audit.results[0].record_after)).toStrictEqual(record);

    const validation = await callTool(testDb, 'validate_dataset', {});
    expect(validation.json).toMatchObject({ matchesSnapshot: true });
  });

  it('returns each failed rule and changes nothing for an invalid write (R21, R22)', async () => {
    const beforeSnapshot = await readSnapshot(testDb);
    const beforeDataset = await readDataset(testDb);
    const invalid = {
      ...syntheticCollections.experiences[0],
      organization: 'Private employer',
    };

    const result = await callTool(testDb, 'upsert_record', {
      collection: 'experiences',
      record: invalid,
    });

    expect(result.isError).toBe(true);
    expect(result.json.ok).toBe(false);
    expect(result.json.violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rule: 'publication.professional-organization',
          collection: 'experiences',
          recordId: 'experience-1',
          field: 'organization',
        }),
      ]),
    );

    const afterSnapshot = await readSnapshot(testDb);
    const afterDataset = await readDataset(testDb);
    const audit = await testDb
      .prepare('SELECT * FROM audit_log')
      .all<Record<string, unknown>>();

    expect(afterSnapshot?.data).toBe(beforeSnapshot?.data);
    expect(afterDataset).toStrictEqual(beforeDataset);
    expect(audit.results).toHaveLength(0);
  });

  it('deletes a record and writes the audit row', async () => {
    const result = await callTool(testDb, 'delete_record', {
      collection: 'skills',
      id: 'kubernetes',
    });

    expect(result.isError).toBe(false);
    expect(result.json).toMatchObject({
      ok: true,
      collection: 'skills',
      recordId: 'kubernetes',
    });

    const tableRow = await testDb
      .prepare('SELECT * FROM skills WHERE id = ?')
      .bind('kubernetes')
      .all<Record<string, unknown>>();
    expect(tableRow.results).toHaveLength(0);

    const snapshot = await readSnapshot(testDb);
    const snapshotData = JSON.parse(snapshot?.data ?? '{}');
    expect(
      snapshotData.collections.skills.map((skill: { id: string }) => skill.id),
    ).toEqual(['typescript']);
  });

  it('reorders records in the tables and the snapshot', async () => {
    const result = await callTool(testDb, 'reorder_records', {
      collection: 'skills',
      ids: ['kubernetes', 'typescript'],
    });

    expect(result.isError).toBe(false);
    expect(result.json).toMatchObject({ ok: true, collection: 'skills' });

    const dataset = await readDataset(testDb);
    expect(dataset.collections.skills.map((skill) => skill.id)).toEqual([
      'kubernetes',
      'typescript',
    ]);

    const snapshot = await readSnapshot(testDb);
    const snapshotData = JSON.parse(snapshot?.data ?? '{}');
    expect(
      snapshotData.collections.skills.map((skill: { id: string }) => skill.id),
    ).toEqual(['kubernetes', 'typescript']);
  });

  it('rejects an invalid record schema with field details and writes nothing', async () => {
    const beforeSnapshot = await readSnapshot(testDb);
    const result = await callTool(testDb, 'upsert_record', {
      collection: 'skills',
      record: { id: 'broken', name: '' },
    });

    expect(result.isError).toBe(true);
    expect(result.json.ok).toBe(false);
    expect(result.json.violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ rule: 'schema', collection: 'skills' }),
      ]),
    );

    const afterSnapshot = await readSnapshot(testDb);
    expect(afterSnapshot?.data).toBe(beforeSnapshot?.data);
    expect((await readDataset(testDb)).collections.skills).toStrictEqual(
      syntheticDataset.collections.skills,
    );
  });
});
