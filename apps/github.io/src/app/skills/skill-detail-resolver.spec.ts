import { portfolioData } from '../../test-support/render-with-portfolio-data';
import { resolveSkillDetail } from './skill-detail-resolver';

const { skillDetailSources: sources } = portfolioData;
const { detailRecords, evidenceItems, experiences, projects } = sources;

function getKubernetesDetailRecord() {
  const record = detailRecords.find(({ skillId }) => skillId === 'kubernetes');

  if (!record) {
    throw new Error('Expected Kubernetes detail record fixture.');
  }

  return record;
}

describe('resolveSkillDetail', () => {
  it('resolves Kubernetes enrichment in its authored order', () => {
    const result = resolveSkillDetail('kubernetes', sources);

    expect(result.status).toBe('found');
    if (result.status !== 'found') return;

    expect(result.value.skill.name).toBe('Kubernetes');
    expect(result.value.experiences.map(({ id }) => id)).toEqual([
      'example-platform-operations',
      'example-gitops-reliability',
    ]);
    expect(result.value.relatedSkills.map(({ id }) => id)).toEqual([
      'kubernetes',
      'terraform',
      'helm',
      'argo-cd',
      'kustomize',
      'prometheus',
      'grafana',
      'github-actions',
    ]);
    expect(result.value.experienceEvidence.map(({ id }) => id)).toEqual([
      'example-cluster-operations',
      'example-telemetry',
      'example-gitops-handoff',
    ]);
    expect(
      result.value.experienceEvidence.every(
        ({ type }) => type === 'experience',
      ),
    ).toBe(true);
    expect(result.value.projects.map(({ id }) => id)).toEqual(['homelab']);
    expect(result.value).not.toHaveProperty('experienceSummary');
  });

  it('authors detail records for every public experience skill', () => {
    const detailRecordSkillIds = new Set(
      detailRecords.map((record) => record.skillId),
    );
    const publicExperienceSkillIds = [
      ...new Set(
        experiences
          .filter(
            (experience) =>
              experience.isPublic && experience.isSensitive !== true,
          )
          .flatMap((experience) => experience.skillIds),
      ),
    ];

    expect(
      publicExperienceSkillIds.filter(
        (skillId) => !detailRecordSkillIds.has(skillId),
      ),
    ).toEqual([]);
  });

  it('preserves authored experience order independently of source order', () => {
    const [experienceId] = getKubernetesDetailRecord().experienceIds;
    const experience = experiences.find(({ id }) => id === experienceId);

    if (!experience) {
      throw new Error('Expected the Kubernetes experience fixture.');
    }

    const followUpExperience = {
      ...experience,
      id: 'kubernetes-delivery-follow-up',
      title: 'Kubernetes delivery follow-up',
    };
    const result = resolveSkillDetail('kubernetes', {
      ...sources,
      detailRecords: [
        {
          ...getKubernetesDetailRecord(),
          experienceIds: [followUpExperience.id, experience.id],
        },
      ],
      experiences: [...experiences, followUpExperience],
    });

    expect(result).toMatchObject({ status: 'found' });
    if (result.status !== 'found') return;

    expect(result.value.experiences.map(({ id }) => id)).toEqual([
      followUpExperience.id,
      experience.id,
    ]);
  });

  it('resolves a known skill without invented enrichment', () => {
    const result = resolveSkillDetail('react', sources);

    expect(result.status).toBe('found');
    if (result.status !== 'found') return;

    expect(result.value.experiences).toEqual([]);
    expect(result.value.relatedSkills).toEqual([]);
    expect(result.value.experienceEvidence).toEqual([]);
    expect(result.value.projects).toEqual([]);
    expect(result.value).not.toHaveProperty('experienceSummary');
  });

  it('derives public experience evidence from capability skill support', () => {
    const result = resolveSkillDetail('github-actions', sources);

    expect(result.status).toBe('found');
    if (result.status !== 'found') return;

    expect(result.value.experiences.map(({ id }) => id)).toEqual([
      'example-monorepo',
    ]);
    expect(result.value.relatedSkills.map(({ name }) => name)).toEqual(
      expect.arrayContaining(['GitHub Actions', 'Nx', 'Kustomize', 'Argo CD']),
    );
    expect(result.value.projects).toEqual([]);
    expect(result.value.experienceEvidence.map(({ id }) => id)).toEqual([
      'example-gitops-handoff',
      'example-quality-gates',
    ]);
    expect(
      result.value.experienceEvidence.every(
        ({ type, isPublic, isSensitive }) =>
          type === 'experience' && isPublic && isSensitive !== true,
      ),
    ).toBe(true);
  });

  it('matches derived skill evidence by title when a label differs from the skill name', () => {
    const supportedEvidence = evidenceItems.find(
      (item) => item.id === 'example-gitops-handoff',
    );

    expect(supportedEvidence).toBeDefined();
    if (!supportedEvidence) {
      throw new Error('Expected GitHub Actions support evidence fixture.');
    }

    const result = resolveSkillDetail('github-actions', {
      ...sources,
      evidenceItems: [
        {
          id: 'synthetic-github-actions-skill',
          title: 'GitHub Actions',
          label: 'Actions',
          type: 'skill',
          capabilityKeys: ['continuous-delivery'],
          summary: 'Short alias skill record.',
          technologies: ['Actions'],
          supportingEvidenceIds: ['example-gitops-handoff'],
          isPublic: true,
          strength: 'supporting',
        },
        supportedEvidence,
      ],
    });

    expect(result.status).toBe('found');
    if (result.status !== 'found') return;

    expect(result.value.experienceEvidence.map(({ id }) => id)).toContain(
      'example-gitops-handoff',
    );
  });

  it('matches derived skill evidence by technology when title and label differ', () => {
    const supportedEvidence = evidenceItems.find(
      (item) => item.id === 'example-gitops-handoff',
    );

    expect(supportedEvidence).toBeDefined();
    if (!supportedEvidence) {
      throw new Error('Expected GitHub Actions support evidence fixture.');
    }

    const result = resolveSkillDetail('github-actions', {
      ...sources,
      evidenceItems: [
        {
          id: 'synthetic-actions-technology-skill',
          title: 'Workflow automation',
          label: 'Actions',
          type: 'skill',
          capabilityKeys: ['continuous-delivery'],
          summary: 'Technology-linked skill record.',
          technologies: ['GitHub Actions'],
          supportingEvidenceIds: ['example-gitops-handoff'],
          isPublic: true,
          strength: 'supporting',
        },
        supportedEvidence,
      ],
    });

    expect(result.status).toBe('found');
    if (result.status !== 'found') return;

    expect(result.value.experienceEvidence.map(({ id }) => id)).toContain(
      'example-gitops-handoff',
    );
  });

  it('distinguishes an unknown skill from a basic known skill', () => {
    expect(resolveSkillDetail('unknown-skill', sources)).toEqual({
      status: 'not-found',
    });
  });

  it('rejects missing, private, and sensitive evidence references', () => {
    const kubernetesDetail = getKubernetesDetailRecord();

    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          { ...kubernetesDetail, experienceEvidenceIds: ['missing-evidence'] },
        ],
      }),
    ).toThrow('missing evidence "missing-evidence"');

    for (const evidence of [
      { ...evidenceItems[0], id: 'private', isPublic: false },
      {
        ...evidenceItems[0],
        id: 'sensitive',
        isPublic: true,
        isSensitive: true,
      },
    ]) {
      expect(() =>
        resolveSkillDetail('kubernetes', {
          ...sources,
          detailRecords: [
            { ...kubernetesDetail, experienceEvidenceIds: [evidence.id] },
          ],
          evidenceItems: [...evidenceItems, evidence],
        }),
      ).toThrow(/public, non-sensitive evidence/);
    }
  });

  it('rejects a public, non-sensitive non-experience evidence reference', () => {
    const projectEvidence = {
      ...evidenceItems[0],
      id: 'project-evidence',
      type: 'project' as const,
      isPublic: true,
      isSensitive: false,
    };

    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          {
            ...getKubernetesDetailRecord(),
            experienceEvidenceIds: [projectEvidence.id],
          },
        ],
        evidenceItems: [...evidenceItems, projectEvidence],
      }),
    ).toThrow(
      'must reference experience evidence; received "project-evidence"',
    );
  });

  it('rejects missing, private, and sensitive experience references', () => {
    const kubernetesDetail = getKubernetesDetailRecord();

    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          { ...kubernetesDetail, experienceIds: ['missing-experience'] },
        ],
      }),
    ).toThrow('missing experience "missing-experience"');

    for (const experience of [
      { ...experiences[0], id: 'private-experience', isPublic: false },
      {
        ...experiences[0],
        id: 'sensitive-experience',
        isPublic: true,
        isSensitive: true,
      },
    ]) {
      expect(() =>
        resolveSkillDetail('kubernetes', {
          ...sources,
          detailRecords: [
            { ...kubernetesDetail, experienceIds: [experience.id] },
          ],
          experiences: [...experiences, experience],
        }),
      ).toThrow(/public, non-sensitive experience/);
    }
  });

  it('rejects experience references that are not linked back to the skill', () => {
    const crossSkillExperience = {
      ...experiences[0],
      id: 'cross-skill-experience',
      skillIds: ['react'],
    };

    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          {
            ...getKubernetesDetailRecord(),
            experienceIds: [crossSkillExperience.id],
          },
        ],
        experiences: [...experiences, crossSkillExperience],
      }),
    ).toThrow(
      'Skill detail "kubernetes" references experience "cross-skill-experience" that is not linked to the skill.',
    );
  });

  it('rejects duplicate experience source IDs before resolving references', () => {
    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        experiences: [
          ...experiences,
          { ...experiences[0], title: 'Unexpected duplicate experience' },
        ],
      }),
    ).toThrow('Duplicate experience source ID "example-delivery-pipeline".');
  });

  it('rejects duplicate detail records before a later record can bypass validation', () => {
    const privateEvidence = {
      ...evidenceItems[0],
      id: 'private-duplicate-record-evidence',
      isPublic: false,
    };

    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          getKubernetesDetailRecord(),
          {
            ...getKubernetesDetailRecord(),
            experienceEvidenceIds: [privateEvidence.id],
          },
        ],
        evidenceItems: [...evidenceItems, privateEvidence],
      }),
    ).toThrow('Duplicate skill detail record for "kubernetes".');
  });

  it('rejects missing project references', () => {
    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        detailRecords: [
          {
            ...getKubernetesDetailRecord(),
            projectIds: ['missing-project'],
          },
        ],
      }),
    ).toThrow('missing project "missing-project"');
  });

  // Production mutation caught: removing project-source collision detection
  // lets the later duplicate silently replace the referenced project.
  it('rejects duplicate project source IDs before resolving references', () => {
    expect(() =>
      resolveSkillDetail('kubernetes', {
        ...sources,
        projects: [
          ...projects,
          { ...projects[1], title: 'Unexpected duplicate project' },
        ],
      }),
    ).toThrow('Duplicate project source ID "homelab".');
  });

  it('resolves every synthetic detail record', () => {
    for (const detail of detailRecords) {
      expect(resolveSkillDetail(detail.skillId, sources)).toMatchObject({
        status: 'found',
      });
    }
  });
});
