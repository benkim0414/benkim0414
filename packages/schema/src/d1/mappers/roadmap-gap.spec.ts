import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { certificationMapper } from './certification.ts';
import { roadmapGapMapper } from './roadmap-gap.ts';
import { roadmapNodeMapper } from './roadmap-node.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';

describe('roadmap gap mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
    await insertRecord(
      testDb,
      certificationMapper,
      syntheticCollections.certifications[0],
      0,
    );
    await insertRecord(
      testDb,
      roadmapNodeMapper,
      syntheticCollections['roadmap-nodes'][0],
      0,
    );
  });

  it('round trips a roadmap gap and its recommended items through local D1', async () => {
    const record = syntheticCollections['roadmap-gaps'][0];

    await expect(
      roundTrip(testDb, roadmapGapMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
