import { portfolioData } from '../../test-support/render-with-portfolio-data';
import {
  getCapabilityEvidenceMatrix,
  getEvidenceTypeCounts,
  getPublicCapabilityEvidence,
} from './devops-capability-evidence.scoring';
import {
  getCapabilityScoreSummary,
  getEvidenceTypeSummary,
} from './devops-capability-evidence.summary';
import type { DoraCapabilityScore } from './devops-capability-evidence.types';

const { capabilities, evidenceItems } = portfolioData;

describe('devOpsCapabilityEvidence scoring', () => {
  it('filters private and unsupported skill evidence out of public scoring', () => {
    const evidence = getPublicCapabilityEvidence([
      ...evidenceItems,
      {
        id: 'unsupported-skill',
        title: 'Unsupported Tool',
        type: 'skill',
        capabilityKeys: ['test-automation'],
        summary: 'This skill lacks supporting evidence and should not score.',
        isPublic: true,
        strength: 'supporting',
      },
      {
        id: 'private-detail',
        title: 'Private Deployment Record',
        type: 'experience',
        capabilityKeys: ['deployment-automation'],
        summary: 'Private operational detail.',
        isPublic: false,
        strength: 'primary',
      },
      {
        id: 'sensitive-detail',
        title: 'Sensitive Public Deployment Record',
        type: 'experience',
        capabilityKeys: ['deployment-automation'],
        summary: 'Publicly marked but sensitive operational detail.',
        isPublic: true,
        isSensitive: true,
        strength: 'primary',
      },
      {
        id: 'sensitive-skill-support',
        title: 'Sensitive Skill Support',
        type: 'experience',
        capabilityKeys: ['test-automation'],
        summary: 'Sensitive evidence that must not validate a public skill.',
        isPublic: true,
        isSensitive: true,
        strength: 'primary',
      },
      {
        id: 'sensitive-only-skill',
        title: 'Sensitive-Only Tool Skill',
        type: 'skill',
        capabilityKeys: ['test-automation'],
        summary: 'A public skill backed only by sensitive evidence.',
        isPublic: true,
        strength: 'supporting',
        supportingEvidenceIds: ['sensitive-skill-support'],
      },
    ]);

    expect(evidence.map((item) => item.id)).not.toContain('unsupported-skill');
    expect(evidence.map((item) => item.id)).not.toContain('private-detail');
    expect(evidence.map((item) => item.id)).not.toContain('sensitive-detail');
    expect(evidence.map((item) => item.id)).not.toContain(
      'sensitive-only-skill',
    );
  });

  it('requires a public non-skill support item with a shared capability for skills', () => {
    const evidence = getPublicCapabilityEvidence([
      {
        id: 'delivery-summary',
        title: 'Delivery workflow summary',
        type: 'experience',
        capabilityKeys: ['continuous-delivery'],
        summary: 'Public-safe summary of delivery workflow ownership.',
        isPublic: true,
        strength: 'primary',
      },
      {
        id: 'self-supported-skill',
        title: 'Self-supported skill',
        type: 'skill',
        capabilityKeys: ['continuous-delivery'],
        summary:
          'A skill that incorrectly identifies itself as supporting evidence.',
        isPublic: true,
        strength: 'supporting',
        supportingEvidenceIds: ['self-supported-skill'],
      },
      {
        id: 'circular-skill-one',
        title: 'Circular skill one',
        type: 'skill',
        capabilityKeys: ['continuous-delivery'],
        summary:
          'A skill that incorrectly relies on another skill for evidence.',
        isPublic: true,
        strength: 'supporting',
        supportingEvidenceIds: ['circular-skill-two'],
      },
      {
        id: 'circular-skill-two',
        title: 'Circular skill two',
        type: 'skill',
        capabilityKeys: ['continuous-delivery'],
        summary:
          'A second skill that completes an invalid evidence-only cycle.',
        isPublic: true,
        strength: 'supporting',
        supportingEvidenceIds: ['circular-skill-one'],
      },
      {
        id: 'wrong-capability-skill',
        title: 'Wrong capability skill',
        type: 'skill',
        capabilityKeys: ['test-automation'],
        summary:
          'A skill supported by public evidence for an unrelated capability.',
        isPublic: true,
        strength: 'supporting',
        supportingEvidenceIds: ['delivery-summary'],
      },
    ]);

    expect(evidence.map((item) => item.id)).toEqual(['delivery-summary']);
  });

  it('omits definitions without evidence from the matrix', () => {
    const definitionsWithoutEvidence = [
      { key: 'test-automation', label: 'Test Automation', shortLabel: 'Tests' },
    ] as const;
    const evidenceWithoutTestAutomation = evidenceItems.filter(
      (item) => !item.capabilityKeys.includes('test-automation'),
    );

    expect(
      getCapabilityEvidenceMatrix(
        evidenceWithoutTestAutomation,
        definitionsWithoutEvidence,
      ),
    ).toEqual([]);
  });

  it('groups evidence counts by type and capability', () => {
    expect(getEvidenceTypeCounts(evidenceItems)).toMatchObject({
      experience: 9,
      learning: 1,
      certification: 3,
      project: 1,
      skill: 23,
    });

    expect(
      getCapabilityEvidenceMatrix(evidenceItems, capabilities).find(
        (row) => row.capabilityKey === 'flexible-infrastructure',
      ),
    ).toMatchObject({
      label: 'Flexible Infrastructure',
      counts: { certification: 3, experience: 1, project: 1, skill: 2 },
    });
  });

  it('builds accessible summaries', () => {
    const scores: DoraCapabilityScore[] = [
      {
        capabilityKey: 'continuous-delivery',
        label: 'Continuous Delivery',
        score: 3.5,
        maxScore: 5,
        evidenceIds: ['delivery-evidence'],
        strongestEvidenceId: 'delivery-evidence',
        evidenceCounts: { experience: 1 },
      },
    ];

    expect(getCapabilityScoreSummary(scores)).toContain(
      'Continuous Delivery 3.5 of 5',
    );
    expect(getEvidenceTypeSummary(getEvidenceTypeCounts(evidenceItems))).toBe(
      'Evidence includes 23 skills, 1 learning item, 9 experience items, 3 certifications, and 1 project.',
    );
  });
});
