import { portfolioData } from '../../test-support/render-with-portfolio-data';
import {
  getDoraCapabilityCardEvidenceSummary,
  getDoraCapabilityCardEvidenceRows,
} from './dora-capability-card.evidence';
import type {
  CapabilityEvidenceItem,
  DoraCapabilityScore,
} from './devops-capability-evidence.types';

const { capabilityScores, evidenceItems } = portfolioData;

function evidence(
  overrides: Partial<CapabilityEvidenceItem>,
): CapabilityEvidenceItem {
  return {
    id: 'evidence',
    title: 'Evidence',
    label: 'Evidence',
    type: 'experience',
    capabilityKeys: ['continuous-integration'],
    summary: 'Public-safe DORA card helper test evidence.',
    isPublic: true,
    strength: 'strong',
    ...overrides,
  };
}

describe('getDoraCapabilityCardEvidenceSummary', () => {
  it.each([
    ['continuous-integration', 'Synthetic CI evidence summary.'],
    ['continuous-delivery', 'Synthetic Delivery evidence summary.'],
    ['documentation-quality', 'Synthetic Docs evidence summary.'],
  ] as const)('returns the score-owned %s evidence summary', (key, summary) => {
    expect(getDoraCapabilityCardEvidenceSummary(key, capabilityScores)).toBe(
      summary,
    );
  });

  it('returns undefined when the score collection has no matching summary', () => {
    expect(
      getDoraCapabilityCardEvidenceSummary('test-automation', []),
    ).toBeUndefined();
    expect(
      getDoraCapabilityCardEvidenceSummary('continuous-delivery', undefined),
    ).toBeUndefined();
  });
});

describe('getDoraCapabilityCardEvidenceRows', () => {
  it.each([
    [
      'continuous-delivery',
      ['example-pipeline-platform', 'example-gitops-handoff'],
      [
        'continuous-delivery-skill-aws-codepipeline',
        'continuous-delivery-skill-argo-cd',
        'continuous-delivery-skill-kubernetes',
        'continuous-delivery-skill-github-actions',
      ],
      [],
    ],
    [
      'flexible-infrastructure',
      ['example-cluster-operations', 'example-homelab'],
      [
        'flexible-infrastructure-skill-kubernetes',
        'flexible-infrastructure-skill-terraform',
      ],
      [
        'example-kcna-certification',
        'example-cka-certification',
        'example-ckad-certification',
      ],
    ],
    [
      'documentation-quality',
      ['example-documentation'],
      ['documentation-quality-skill-markdown'],
      [],
    ],
  ] as const)(
    'selects the %s evidence rows of the data set',
    (key, experienceIds, skillIds, certificationIds) => {
      const rows = getDoraCapabilityCardEvidenceRows(
        key,
        evidenceItems,
        capabilityScores,
      );

      expect(rows.map((row) => row.group)).toEqual(
        certificationIds.length > 0
          ? ['applied', 'certifications', 'skills']
          : ['applied', 'skills'],
      );
      expect(
        rows
          .find(({ group }) => group === 'certifications')
          ?.evidence.map(({ id }) => id),
      ).toEqual(certificationIds.length > 0 ? certificationIds : undefined);
      expect(
        rows
          .find(({ group }) => group === 'applied')
          ?.evidence.map((item) => item.id),
      ).toEqual(experienceIds);
      expect(
        rows
          .find(({ group }) => group === 'skills')
          ?.evidence.map((item) => item.id),
      ).toEqual(skillIds);
    },
  );

  it('selects evidence in score order, not in catalog order', () => {
    const rows = getDoraCapabilityCardEvidenceRows(
      'continuous-integration',
      [...evidenceItems].reverse(),
      capabilityScores,
    );

    expect(rows.map((row) => row.group)).toEqual(['applied', 'skills']);
    expect(rows[0]?.evidence.map((item) => item.id)).toEqual([
      'example-quality-gates',
      'example-test-suite',
    ]);
    expect(rows[1]?.evidence).toHaveLength(3);
  });

  it('groups each evidence type under semantic evidence groups', () => {
    const rows = getDoraCapabilityCardEvidenceRows('continuous-integration', [
      evidence({ id: 'experience', type: 'experience' }),
      evidence({ id: 'project', type: 'project' }),
      evidence({ id: 'certification', type: 'certification' }),
      evidence({ id: 'skill', type: 'skill' }),
      evidence({ id: 'learning', type: 'learning' }),
      evidence({ id: 'education', type: 'education' }),
    ]);

    expect(rows.map((row) => row.group)).toEqual([
      'applied',
      'certifications',
      'skills',
      'learning',
    ]);
    expect(rows.map((row) => row.evidence.map((item) => item.id))).toEqual([
      ['experience', 'project'],
      ['certification'],
      ['skill'],
      ['learning', 'education'],
    ]);
  });

  it('falls back to capability key filtering when scores are absent', () => {
    const rows = getDoraCapabilityCardEvidenceRows('test-automation', [
      evidence({
        id: 'test-skill',
        title: 'TypeScript',
        type: 'skill',
        capabilityKeys: ['test-automation'],
      }),
      evidence({
        id: 'test-experience',
        label: 'Regression gates',
        type: 'experience',
        capabilityKeys: ['test-automation'],
      }),
      evidence({
        id: 'unrelated',
        label: 'Unrelated',
        capabilityKeys: ['version-control'],
      }),
    ]);

    expect(rows).toHaveLength(2);
    expect(rows[0]?.group).toBe('applied');
    expect(rows[0]?.evidence.map((item) => item.id)).toEqual([
      'test-experience',
    ]);
    expect(rows[1]?.group).toBe('skills');
    expect(rows[1]?.evidence.map((item) => item.id)).toEqual(['test-skill']);
  });

  it('omits curated score ids that are not present in the evidence catalog', () => {
    const scores: DoraCapabilityScore[] = [
      {
        capabilityKey: 'continuous-delivery',
        label: 'Delivery',
        score: 4,
        maxScore: 5,
        evidenceIds: ['missing', 'delivery'],
        strongestEvidenceId: 'delivery',
        evidenceCounts: { experience: 1 },
      },
    ];
    const rows = getDoraCapabilityCardEvidenceRows(
      'continuous-delivery',
      [
        evidence({
          id: 'delivery',
          label: 'Delivery',
          capabilityKeys: ['continuous-delivery'],
        }),
      ],
      scores,
    );

    expect(rows).toHaveLength(1);
    expect(rows[0]?.evidence.map((item) => item.id)).toEqual(['delivery']);
  });

  it('returns an empty array when there is no matching evidence', () => {
    expect(
      getDoraCapabilityCardEvidenceRows('pervasive-security', [
        evidence({ id: 'ci-only', capabilityKeys: ['continuous-integration'] }),
      ]),
    ).toEqual([]);
  });
});
