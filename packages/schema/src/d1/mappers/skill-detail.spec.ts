import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { capabilityMapper } from './capability.ts';
import { evidenceMapper } from './evidence.ts';
import { experienceMapper } from './experience.ts';
import { initiativeMapper } from './initiative.ts';
import { projectMapper } from './project.ts';
import { skillDetailMapper } from './skill-detail.ts';
import { skillMapper } from './skill.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';

describe('skill detail mapper', () => {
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
    await insertRecord(
      testDb,
      experienceMapper,
      syntheticCollections.experiences[0],
      0,
    );
  });

  it('round trips a skill detail record and its links through local D1', async () => {
    const record = syntheticCollections['skill-details'][0];

    await expect(
      roundTrip(testDb, skillDetailMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
