import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import type { Skill } from '../../records/skill.ts';
import { resetDatabase, roundTrip, testDb } from './test-helpers.ts';
import { skillMapper } from './skill.ts';

describe('skill mapper', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('round trips a skill and its ordered lists through local D1', async () => {
    const record = syntheticCollections.skills[1];

    await expect(
      roundTrip(testDb, skillMapper, record, 1),
    ).resolves.toStrictEqual([record]);
  });

  it('round trips embedded certifications and their ordered fields', async () => {
    const record = {
      id: 'certified-skill',
      name: 'Certified skill',
      description: 'A skill with an embedded certification.',
      categories: ['Cloud'],
      primaryUse: 'Testing certification mapping',
      confidence: 5,
      iconSlug: 'certified',
      keywords: ['certification'],
      certifications: [
        {
          title: 'CKA',
          url: 'https://example.test/cka.pdf',
          skills: ['Kubernetes', 'Linux'],
          expiresAt: '2028-04-20T10:00:00+10:00',
          citationIcon: 'cka',
          metadata: {
            id: 'LF-example',
            name: 'Certified Kubernetes Administrator',
            completedAt: '2025-04-20',
          },
        },
      ],
    } satisfies Skill;

    await expect(
      roundTrip(testDb, skillMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });
});
