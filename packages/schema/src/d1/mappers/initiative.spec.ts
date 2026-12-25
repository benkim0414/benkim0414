import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { resetDatabase, roundTrip, testDb } from './test-helpers.ts';
import { initiativeMapper } from './initiative.ts';

describe('initiative mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('round trips an initiative through local D1', async () => {
    const record = syntheticCollections.initiatives[0];

    await expect(
      roundTrip(testDb, initiativeMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
