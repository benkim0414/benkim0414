import { beforeEach, describe, expect, it } from 'vitest';

import { syntheticCollections } from '../../fixtures/dataset.ts';
import { evidenceSchema, type Evidence } from '../../records/evidence.ts';
import { capabilityMapper } from './capability.ts';
import { evidenceMapper } from './evidence.ts';
import { initiativeMapper } from './initiative.ts';
import {
  insertRecord,
  resetDatabase,
  roundTrip,
  testDb,
} from './test-helpers.ts';

describe('evidence mapper', () => {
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
  });

  it('round trips a canonical evidence record with details through local D1', async () => {
    const record = syntheticCollections.evidence[0];

    await expect(
      roundTrip(testDb, evidenceMapper, record, 0),
    ).resolves.toStrictEqual([record]);
  });

  it('round trips skill evidence with support links through local D1', async () => {
    const support = syntheticCollections.evidence[0];
    const record = syntheticCollections.evidence[1];

    await roundTrip(testDb, evidenceMapper, support, 0);
    await expect(
      roundTrip(testDb, evidenceMapper, record, 1),
    ).resolves.toStrictEqual([support, record]);
  });

  it('round trips every field of the evidence schema through local D1', async () => {
    const support = syntheticCollections.evidence[0];
    const record: Evidence = {
      ...support,
      id: 'evidence-all-fields',
      type: 'certification',
      date: '2025-04-20',
      endDate: '2028-04-20',
      citationIcon: 'cka',
      certificationMetadata: {
        id: 'LF-example',
        name: 'Certified Kubernetes Administrator',
        completedAt: '2025-04-20',
      },
      issuer: 'Example issuer',
      organization: 'Example foundation',
      learningKind: 'course',
      proofUrl: 'https://example.test/certificate.pdf',
      isSensitive: false,
      supportingEvidenceIds: [support.id],
    };

    expect(Object.keys(record).sort()).toEqual(
      Object.keys(evidenceSchema.shape).sort(),
    );

    await roundTrip(testDb, evidenceMapper, support, 0);
    await expect(
      roundTrip(testDb, evidenceMapper, record, 1),
    ).resolves.toStrictEqual([support, record]);
  });
});
