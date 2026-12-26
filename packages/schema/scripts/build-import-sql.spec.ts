import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticDataset } from '../src/fixtures/dataset.ts';
import { resetDatabase, testDb } from '../src/d1/mappers/test-helpers.ts';
import { readDataset, readSnapshot } from '../src/d1/read.ts';
import { renderSqlStatements } from '../src/d1/render-sql.ts';
import { buildImportSql } from './build-import-sql.ts';

describe('build-import-sql', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('validates the seed and emits import SQL for tables and the snapshot', async () => {
    const result = await buildImportSql(syntheticDataset);

    expect(result.ok).toBe(true);

    if (!result.ok) {
      return;
    }

    expect(result.sql).toContain('INSERT INTO skills');
    expect(result.sql).toContain('INSERT INTO snapshots');
    expect(result.sql.endsWith(';\n')).toBe(true);

    for (const sql of renderSqlStatements(result.statements)) {
      await testDb.prepare(sql).run();
    }

    await expect(readDataset(testDb)).resolves.toStrictEqual(syntheticDataset);

    const snapshot = await readSnapshot(testDb);
    expect(snapshot?.etag).toBe(result.etag);
    expect(JSON.parse(snapshot?.data ?? '{}')).toStrictEqual(syntheticDataset);
  });

  it('returns rule violations and no SQL for an invalid seed', async () => {
    const invalid = {
      ...syntheticDataset,
      collections: {
        ...syntheticDataset.collections,
        skills: [
          {
            ...syntheticDataset.collections.skills[0],
            name: '',
          },
        ],
      },
    };

    const result = await buildImportSql(invalid);

    expect(result.ok).toBe(false);

    if (result.ok) {
      return;
    }

    expect(result.violations).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          rule: 'schema',
          collection: 'skills',
          recordId: 'typescript',
          field: 'name',
        }),
      ]),
    );
  });
});
