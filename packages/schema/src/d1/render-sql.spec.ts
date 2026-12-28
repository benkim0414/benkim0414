import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections, syntheticDataset } from '../fixtures/dataset.ts';
import {
  resetDatabase,
  runStatements,
  testDb,
} from './mappers/test-helpers.ts';
import { readDataset, readSnapshot } from './read.ts';
import {
  renderSqlScript,
  renderSqlStatement,
  renderSqlStatements,
  renderSqlValue,
} from './render-sql.ts';
import {
  buildAuditStatement,
  buildDatasetInsertStatements,
  buildSnapshotStatement,
  buildSnapshotStatements,
  buildUpsertStatements,
} from './write.ts';

const tableNames = async (): Promise<string[]> => {
  const result = await testDb
    .prepare(
      "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'd1_%' ORDER BY name",
    )
    .all<{ name: string }>();

  return result.results.map((row) => row.name);
};

const dumpRows = async (): Promise<Record<string, unknown[]>> => {
  const dump: Record<string, unknown[]> = {};

  for (const table of await tableNames()) {
    const result = await testDb
      .prepare(`SELECT * FROM ${table} ORDER BY rowid`)
      .all<Record<string, unknown>>();
    dump[table] = result.results;
  }

  return dump;
};

describe('render-sql', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('renders SQL literals with escaping', () => {
    expect(renderSqlValue(null)).toBe('NULL');
    expect(renderSqlValue(42)).toBe('42');
    expect(renderSqlValue("O'Reilly")).toBe("'O''Reilly'");
    expect(() => renderSqlValue(Number.NaN)).toThrow(/non-finite/);
  });

  it('renders placeholders outside string literals only', () => {
    expect(
      renderSqlStatement({
        sql: "SELECT '?' , ? , ?, ?",
        params: ["O'Reilly", 2, null],
      }),
    ).toBe("SELECT '?' , 'O''Reilly' , 2, NULL");
  });

  it('renders one statement per line in a script', () => {
    const script = renderSqlScript([
      { sql: 'DELETE FROM skills WHERE id = ?', params: ['typescript'] },
      { sql: 'DELETE FROM evidence WHERE id = ?', params: ['evidence-1'] },
    ]);

    expect(script).toBe(
      "DELETE FROM skills WHERE id = 'typescript';\nDELETE FROM evidence WHERE id = 'evidence-1';\n",
    );
  });

  it('produces the same rows as bound statements (R27)', async () => {
    const quotedSkill = {
      ...syntheticCollections.skills[0],
      name: "O'Reilly TypeScript",
      description: "It's typed, with 'quotes'.",
    };
    const statements = [
      ...buildDatasetInsertStatements(syntheticDataset),
      ...buildUpsertStatements('skills', quotedSkill, 0),
      buildSnapshotStatement(syntheticDataset, '"import-etag"'),
      buildAuditStatement({
        time: '2026-01-02T03:04:05.000Z',
        githubLogin: 'owner',
        tool: 'upsert_record',
        collection: 'skills',
        recordId: quotedSkill.id,
        recordBefore: null,
        recordAfter: quotedSkill,
      }),
    ];

    await runStatements(testDb, statements);
    const boundRows = await dumpRows();

    await resetDatabase();

    for (const sql of renderSqlStatements(statements)) {
      await testDb.prepare(sql).run();
    }

    const renderedRows = await dumpRows();
    expect(renderedRows).toStrictEqual(boundRows);

    const dataset = await readDataset(testDb);
    expect(dataset.collections.skills).toContainEqual(quotedSkill);
  });

  it('renders a large snapshot in statements within the D1 limit', async () => {
    const largeDataset = {
      ...syntheticDataset,
      padding: 'x'.repeat(250_000),
    } as typeof syntheticDataset;
    const statements = buildSnapshotStatements(largeDataset, '"large-etag"');
    const rendered = renderSqlStatements(statements);

    expect(statements.length).toBeGreaterThan(1);

    for (const sql of rendered) {
      expect(new TextEncoder().encode(sql).length).toBeLessThanOrEqual(100_000);
      await testDb.prepare(sql).run();
    }

    const snapshot = await readSnapshot(testDb);
    expect(snapshot?.etag).toBe('"large-etag"');
    expect(snapshot?.data).toBe(JSON.stringify(largeDataset));
  });
});

// The schema test target includes src/**/*.spec.ts. Import the import-script
// spec so the same proof run covers the import SQL generator.
import '../../scripts/build-import-sql.spec.ts';
