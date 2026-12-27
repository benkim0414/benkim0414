import type { Dataset } from '../dataset.ts';

export const syntheticDataset = {
  version: 1,
  collections: {
    skills: [
      {
        id: 'typescript',
        name: 'TypeScript',
        description: 'Typed JavaScript for reliable applications.',
        categories: ['Language'],
        primaryUse: 'Type-safe application development',
        confidence: 4,
        iconSlug: 'typescript',
        keywords: ['javascript', 'typed'],
      },
      {
        id: 'kubernetes',
        name: 'Kubernetes',
        description: 'Container orchestration for platform operations.',
        categories: ['Container', 'Cloud'],
        primaryUse: 'Cloud-native platform operations',
        confidence: 4,
        iconSlug: 'kubernetes',
        keywords: ['containers', 'orchestration'],
      },
    ],
    'highlighted-skills': [{ skillId: 'typescript' }],
    certifications: [
      {
        id: 'cka',
        title: 'CKA',
        url: 'https://example.test/certificate.pdf',
        skills: ['Kubernetes'],
        expiresAt: '2028-04-20T10:00:00+10:00',
        citationIcon: 'cka',
        metadata: {
          id: 'LF-example',
          name: 'Certified Kubernetes Administrator',
          completedAt: '2025-04-20',
        },
      },
    ],
    experiences: [
      {
        id: 'experience-1',
        kind: 'professional',
        title: 'Platform delivery',
        summary: 'Built a typed delivery platform.',
        narrative: [
          'Built a typed delivery platform.',
          'Added repeatable validation.',
        ],
        role: 'Platform engineer',
        period: { startedAt: '2024-02' },
        environments: [{ label: 'Production' }],
        skillIds: ['typescript'],
        projectIds: ['project-1'],
        capabilityKeys: ['continuous-integration'],
        technologies: ['TypeScript'],
        isPublic: true,
      },
    ],
    projects: [
      {
        id: 'project-1',
        title: 'Example project',
        description: 'A small synthetic project.',
        skills: [{ label: 'TypeScript' }],
        githubUrl: 'https://example.test/project',
        evidenceIds: ['evidence-1'],
        capabilityKeys: ['continuous-integration'],
      },
    ],
    'skill-details': [
      {
        skillId: 'typescript',
        experienceIds: ['experience-1'],
        experienceEvidenceIds: ['evidence-1'],
        projectIds: ['project-1'],
      },
    ],
    initiatives: [
      {
        id: 'github-actions-monorepo',
        label: 'GitHub Actions monorepo migration',
      },
    ],
    capabilities: [
      {
        key: 'continuous-integration',
        label: 'Continuous Integration',
        shortLabel: 'CI',
        description:
          'Integrates changes frequently with automated checks that expose issues early.',
      },
    ],
    evidence: [
      {
        id: 'evidence-1',
        title: 'Typed CI pipeline',
        label: 'Typed CI',
        type: 'experience',
        capabilityKeys: ['continuous-integration'],
        isPublic: true,
        strength: 'strong',
        summary: 'Built a typed CI pipeline.',
        technologies: ['TypeScript'],
        details: {
          initiative: {
            id: 'github-actions-monorepo',
            label: 'GitHub Actions monorepo migration',
          },
          period: { startedAt: '2024-02-01' },
          metrics: [
            {
              label: 'Pipeline runs',
              value: 10,
              unit: 'count',
              measuredAt: '2026-01-01',
            },
          ],
          facts: ['Built a typed CI pipeline.'],
        },
      },
      {
        id: 'skill-evidence-1',
        title: 'TypeScript',
        label: 'TypeScript',
        type: 'skill',
        capabilityKeys: ['continuous-integration'],
        summary:
          'Evidence-backed Continuous Integration capability with TypeScript.',
        technologies: ['TypeScript'],
        isPublic: true,
        strength: 'strong',
        supportingEvidenceIds: ['evidence-1'],
      },
    ],
    'capability-projections': [
      {
        capabilityKey: 'continuous-integration',
        label: 'CI',
        evidenceIds: ['evidence-1', 'skill-evidence-1'],
        evidenceSummary: 'Built typed continuous integration evidence.',
      },
    ],
    'roadmap-nodes': [
      {
        id: 'ci-cd-tools',
        title: 'CI / CD Tools',
        description:
          'Automate building, testing, and deploying changes through repeatable continuous delivery pipelines.',
        skills: ['GitHub Actions'],
        certifications: [
          {
            id: 'cka',
            title: 'CKA',
            url: 'https://example.test/certificate.pdf',
            skills: ['Kubernetes'],
            expiresAt: '2028-04-20T10:00:00+10:00',
            citationIcon: 'cka',
            metadata: {
              id: 'LF-example',
              name: 'Certified Kubernetes Administrator',
              completedAt: '2025-04-20',
            },
          },
        ],
        evidenceSkillTokens: ['GitHub Actions'],
        coveredRoadmapConcepts: [],
      },
    ],
    'roadmap-gaps': [
      {
        nodeId: 'ci-cd-tools',
        recommendedItems: ['CircleCI'],
      },
    ],
  },
} as const satisfies Dataset;

export const syntheticCollections = syntheticDataset.collections;
