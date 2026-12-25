import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { capabilityMapper } from './capability.ts';
import { capabilityProjectionMapper } from './capability-projection.ts';
import { evidenceMapper } from './evidence.ts';
import { initiativeMapper } from './initiative.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';

describe('capability projection mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
    await insertRecord(
      testDb,
      capabilityMapper,
      syntheticCollections.capabilities[0],
      0,
    );
    await insertRecord(
      testDb,
      initiativeMapper,
      syntheticCollections.initiatives[0],
      0,
    );
    await insertRecord(
      testDb,
      evidenceMapper,
      syntheticCollections.evidence[0],
      0,
    );
    await insertRecord(
      testDb,
      evidenceMapper,
      syntheticCollections.evidence[1],
      1,
    );
  });

  it('round trips a capability projection and its ordered evidence through local D1', async () => {
    const record = syntheticCollections['capability-projections'][0];

    await expect(
      roundTrip(testDb, capabilityProjectionMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
