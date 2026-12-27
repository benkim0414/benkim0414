import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticDataset } from '../fixtures/dataset.ts';
import { validateDataset } from '../rules/index.ts';
import {
  resetDatabase,
  runStatements,
  testDb,
} from './mappers/test-helpers.ts';
import { readDataset, readSnapshot } from './read.ts';
import { buildDatasetInsertStatements } from './write.ts';

describe('D1 read functions', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('returns no snapshot before a snapshot row is written', async () => {
    await expect(readSnapshot(testDb)).resolves.toBeUndefined();
  });

  it('rebuilds the complete fixture data set from tables', async () => {
    await runStatements(
      testDb,
      buildDatasetInsertStatements(syntheticDataset),
    );

    const dataset = await readDataset(testDb);

    expect(dataset).toStrictEqual(syntheticDataset);
    expect(validateDataset(dataset)).toStrictEqual([]);
  });
});
