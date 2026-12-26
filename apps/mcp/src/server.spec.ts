import { createMcpHandler } from 'agents/mcp/server';
import { buildUpsertStatements } from '@benkim0414/schema/d1';
import { syntheticCollections } from '@benkim0414/schema/fixtures';
import { beforeEach, describe, expect, it } from 'vitest';

import { createMcpServer } from './server.ts';
import {
  callMcp,
  resetDatabase,
  seedDataset,
  testDb,
  toolPayload,
} from './test-helpers.ts';

const handler = createMcpHandler(
  () =>
    createMcpServer({
      db: testDb,
      githubLogin: 'owner',
      now: () => new Date('2026-01-02T03:04:05.000Z'),
    }),
  { authContext: { props: { githubLogin: 'owner' } } },
);

const callTool = async (name: string, args: Record<string, unknown>) => {
  const { payload } = await callMcp(handler, {
    jsonrpc: '2.0',
    id: 1,
    method: 'tools/call',
    params: { name, arguments: args },
  });

  return toolPayload(payload);
};

describe('MCP tools', () => {
  beforeEach(async () => {
    await resetDatabase();
    await seedDataset();
  });

  it('lists the nine generic record tools (R18)', async () => {
    const { payload } = await callMcp(handler, {
      jsonrpc: '2.0',
      id: 1,
      method: 'tools/list',
      params: {},
    });

    expect(payload.result?.tools?.map((tool) => tool.name).sort()).toEqual(
      [
        'delete_record',
        'describe_collection',
        'get_record',
        'list_audit_log',
        'list_collections',
        'list_records',
        'reorder_records',
        'upsert_record',
        'validate_dataset',
      ].sort(),
    );
  });

  it('lists collections with their id fields', async () => {
    const result = await callTool('list_collections', {});

    expect(result.isError).toBe(false);
    expect(result.json.collections).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ name: 'skills', idField: 'id' }),
        expect.objectContaining({
          name: 'highlighted-skills',
          idField: 'skillId',
        }),
        expect.objectContaining({
          name: 'roadmap-gaps',
          idField: 'nodeId',
        }),
      ]),
    );
    expect(result.json.collections).toHaveLength(12);
  });

  it('describes a collection with its JSON schema (R19)', async () => {
    const result = await callTool('describe_collection', {
      collection: 'skills',
    });

    expect(result.isError).toBe(false);
    expect(result.json.name).toBe('skills');
    expect(result.json.idField).toBe('id');
    expect(result.json.schema.type).toBe('object');
    expect(result.json.schema.properties).toHaveProperty('name');
    expect(result.json.schema.properties).toHaveProperty('confidence');
    expect(result.json.schema.required).toEqual(
      expect.arrayContaining(['id', 'name', 'confidence']),
    );
  });

  it('lists records and gets one record', async () => {
    const list = await callTool('list_records', { collection: 'skills' });

    expect(list.isError).toBe(false);
    expect(list.json.records).toStrictEqual(syntheticCollections.skills);

    const one = await callTool('get_record', {
      collection: 'skills',
      id: 'typescript',
    });

    expect(one.isError).toBe(false);
    expect(one.json.record).toStrictEqual(syntheticCollections.skills[0]);
  });

  it('returns a tool error for a missing record', async () => {
    const result = await callTool('get_record', {
      collection: 'skills',
      id: 'missing',
    });

    expect(result.isError).toBe(true);
    expect(result.text).toContain('missing');
  });

  it('validates the data set from tables against the snapshot', async () => {
    const valid = await callTool('validate_dataset', {});

    expect(valid.isError).toBe(false);
    expect(valid.json).toMatchObject({
      valid: true,
      matchesSnapshot: true,
      violations: [],
    });

    const changed = {
      ...syntheticCollections.skills[0],
      name: 'Changed only in tables',
    };
    for (const statement of buildUpsertStatements('skills', changed, 0)) {
      await testDb
        .prepare(statement.sql)
        .bind(...statement.params)
        .run();
    }

    const drifted = await callTool('validate_dataset', {});

    expect(drifted.isError).toBe(false);
    expect(drifted.json).toMatchObject({
      valid: true,
      matchesSnapshot: false,
    });

    const snapshot = await callTool('get_record', {
      collection: 'skills',
      id: 'typescript',
    });
    expect(snapshot.json.record.name).toBe('TypeScript');
  });
});
