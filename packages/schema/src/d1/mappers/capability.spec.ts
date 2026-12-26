import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { resetDatabase, roundTrip, testDb } from './test-helpers.ts';
import { capabilityMapper } from './capability.ts';

describe('capability mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('round trips a capability through local D1', async () => {
    const record = syntheticCollections.capabilities[0];

    await expect(
      roundTrip(testDb, capabilityMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
