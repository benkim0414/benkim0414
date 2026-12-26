import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { resetDatabase, roundTrip, testDb } from './test-helpers.ts';
import { certificationMapper } from './certification.ts';

describe('certification mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('round trips a certification through local D1', async () => {
    const record = syntheticCollections.certifications[0];

    await expect(
      roundTrip(testDb, certificationMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
