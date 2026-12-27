import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { capabilityMapper } from './capability.ts';
import { evidenceMapper } from './evidence.ts';
import { initiativeMapper } from './initiative.ts';
import { projectMapper } from './project.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';
import { skillMapper } from './skill.ts';
import { experienceMapper } from './experience.ts';

describe('experience mapper', () => {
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
      skillMapper,
      syntheticCollections.skills[0],
      0,
    );
    await insertRecord(
      testDb,
      projectMapper,
      syntheticCollections.projects[0],
      0,
    );
  });

  it('round trips an experience narrative and its links through local D1', async () => {
    const record = syntheticCollections.experiences[0];

    await expect(
      roundTrip(testDb, experienceMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
