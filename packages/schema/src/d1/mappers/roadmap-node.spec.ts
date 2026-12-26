import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { certificationMapper } from './certification.ts';
import { roadmapNodeMapper } from './roadmap-node.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';

describe('roadmap node mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
    await insertRecord(
      testDb,
      certificationMapper,
      syntheticCollections.certifications[0],
      0,
    );
  });

  it('round trips a roadmap node and its embedded certifications through local D1', async () => {
    const record = syntheticCollections['roadmap-nodes'][0];

    await expect(
      roundTrip(testDb, roadmapNodeMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
