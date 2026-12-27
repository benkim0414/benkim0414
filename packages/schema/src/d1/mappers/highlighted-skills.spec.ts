import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';
import { highlightedSkillMapper } from './highlighted-skills.ts';
import { skillMapper } from './skill.ts';

describe('highlighted skill mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
    await insertRecord(
      testDb,
      skillMapper,
      syntheticCollections.skills[0],
      0,
    );
  });

  it('round trips a highlighted skill through local D1', async () => {
    const record = syntheticCollections['highlighted-skills'][0];

    await expect(
      roundTrip(testDb, highlightedSkillMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
