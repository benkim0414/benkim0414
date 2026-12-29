import type { Dataset } from '../dataset.ts';
import type { Capability, DoraCapabilityKey } from '../records/capability.ts';
import type { Certification } from '../records/certification.ts';
import type { Evidence } from '../records/evidence.ts';
import type { Experience } from '../records/experience.ts';
import type { Initiative } from '../records/initiative.ts';
import type { RoadmapNode } from '../records/roadmap-node.ts';
import type { Skill } from '../records/skill.ts';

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

/*
 * A larger synthetic data set for app tests, stories, and local development.
 * It has enough records to render each page. No record is real portfolio data.
 */

const portfolioCertifications = [
  {
    id: 'kcna',
    title: 'KCNA',
    url: 'https://example.test/certificates/kcna.pdf',
    skills: ['Kubernetes'],
    expiresAt: '2098-01-10T10:00:00+10:00',
    citationIcon: 'kcna',
    metadata: {
      id: 'LF-example-kcna',
      name: 'Kubernetes and Cloud Native Associate',
      completedAt: '2025-01-10',
    },
  },
  {
    id: 'cka',
    title: 'CKA',
    url: 'https://example.test/certificates/cka.pdf',
    skills: ['Kubernetes'],
    expiresAt: '2098-02-20T10:00:00+10:00',
    citationIcon: 'cka',
    metadata: {
      id: 'LF-example-cka',
      name: 'Certified Kubernetes Administrator',
      completedAt: '2025-02-20',
    },
  },
  {
    id: 'ckad',
    title: 'CKAD',
    url: 'https://example.test/certificates/ckad.pdf',
    skills: ['Kubernetes'],
    expiresAt: '2098-03-30T10:00:00+10:00',
    citationIcon: 'ckad',
    metadata: {
      id: 'LF-example-ckad',
      name: 'Certified Kubernetes Application Developer',
      completedAt: '2025-03-30',
    },
  },
] as const satisfies readonly Certification[];

const skill = (
  id: string,
  name: string,
  categories: Skill['categories'],
  confidence: Skill['confidence'],
  keywords: Skill['keywords'],
): Skill => ({
  id,
  name,
  description: `Synthetic ${name} description for tests and stories.`,
  categories,
  primaryUse: `Synthetic ${name} use`,
  confidence,
  iconSlug: id,
  keywords,
});

const portfolioSkills: readonly Skill[] = [
  skill('amazon-ecr', 'Amazon ECR', ['Cloud', 'Container'], 3, ['registry']),
  skill('argo-cd', 'Argo CD', ['CI/CD'], 4, ['gitops', 'argocd']),
  skill('aws-codepipeline', 'AWS CodePipeline', ['CI/CD', 'Cloud'], 4, [
    'release automation',
  ]),
  skill('aws-lambda', 'AWS Lambda', ['Cloud'], 3, ['serverless']),
  skill('claude-code', 'Claude Code', ['Tooling'], 4, ['agents']),
  skill('docker', 'Docker', ['Container'], 4, ['containers', 'images']),
  skill('git', 'Git', ['Tooling'], 4, ['version control']),
  skill('github', 'GitHub', ['Tooling'], 4, ['pull requests']),
  skill('github-actions', 'GitHub Actions', ['CI/CD'], 5, ['workflows']),
  skill('github-packages', 'GitHub Packages', ['Tooling'], 3, ['packages']),
  skill('grafana', 'Grafana', ['Observability'], 3, ['dashboards']),
  skill('helm', 'Helm', ['Container', 'IaC'], 3, ['charts']),
  {
    ...skill('kubernetes', 'Kubernetes', ['Container', 'Cloud'], 4, [
      'cluster operations',
      'orchestration',
    ]),
    certifications: portfolioCertifications.map(
      ({ id: _id, ...certification }) => certification,
    ),
  },
  skill('kustomize', 'Kustomize', ['Container', 'IaC'], 3, ['overlays']),
  skill('markdown', 'Markdown', ['Tooling'], 4, ['documentation']),
  skill('neovim', 'Neovim', ['Tooling'], 4, ['editor']),
  skill('nx', 'Nx', ['Build'], 4, ['monorepo']),
  skill('prometheus', 'Prometheus', ['Observability'], 3, ['metrics']),
  skill('react', 'React', ['Framework'], 4, ['user interface']),
  skill('storybook', 'Storybook', ['Design System', 'Testing'], 3, ['stories']),
  skill('terraform', 'Terraform', ['IaC', 'Cloud'], 4, [
    'provisioning',
    'modules',
  ]),
  skill('tmux', 'Tmux', ['Tooling'], 4, ['terminal']),
  skill('typescript', 'TypeScript', ['Language'], 5, ['typed', 'javascript']),
];

const portfolioInitiatives = [
  { id: 'aws-codepipeline-platform', label: 'Example pipeline platform' },
  { id: 'github-actions-monorepo', label: 'Example monorepo migration' },
  { id: 'delivery-repository-practices', label: 'Example delivery practices' },
  { id: 'automated-testing-practices', label: 'Example testing practices' },
  { id: 'observability-platform', label: 'Example observability platform' },
  { id: 'security-governance', label: 'Example security governance' },
  { id: 'documentation-system', label: 'Example documentation system' },
] as const satisfies readonly Initiative[];

const capability = (
  key: DoraCapabilityKey,
  label: string,
  shortLabel: string,
): Capability => ({
  key,
  label,
  shortLabel,
  description: `Synthetic ${label} description for tests and stories.`,
});

const portfolioCapabilities: readonly Capability[] = [
  capability('continuous-delivery', 'Continuous Delivery', 'Delivery'),
  capability('deployment-automation', 'Deployment Automation', 'Deploys'),
  capability('continuous-integration', 'Continuous Integration', 'CI'),
  capability('test-automation', 'Test Automation', 'Tests'),
  capability(
    'monitoring-observability',
    'Monitoring and Observability',
    'Observability',
  ),
  capability(
    'flexible-infrastructure',
    'Flexible Infrastructure',
    'Infrastructure',
  ),
  capability('pervasive-security', 'Pervasive Security', 'Security'),
  capability('trunk-based-development', 'Trunk-Based Development', 'Trunk'),
  capability('documentation-quality', 'Documentation Quality', 'Docs'),
  capability('version-control', 'Version Control', 'Versioning'),
];

const experienceEvidence = (
  id: string,
  title: string,
  label: string,
  capabilityKeys: Evidence['capabilityKeys'],
  initiative: Initiative,
  technologies: readonly string[],
  strength: Evidence['strength'] = 'strong',
): Evidence => ({
  id,
  title,
  label,
  type: 'experience',
  capabilityKeys,
  summary: `Synthetic summary of ${title}.`,
  details: {
    initiative,
    period: { startedAt: '2024-02-01', endedAt: '2025-06-30' },
    metrics: [
      {
        label: 'Synthetic runs',
        value: 8,
        unit: 'count',
        measuredAt: '2026-01-15',
        denominator: 10,
      },
    ],
    facts: [`Synthetic fact about ${title}.`],
  },
  technologies,
  isPublic: true,
  strength,
});

const [
  pipelineInitiative,
  monorepoInitiative,
  deliveryInitiative,
  testingInitiative,
  observabilityInitiative,
  securityInitiative,
  documentationInitiative,
] = portfolioInitiatives;

const portfolioExperienceEvidence: readonly Evidence[] = [
  experienceEvidence(
    'example-pipeline-platform',
    'Example pipeline platform',
    'Pipeline Platform',
    ['continuous-delivery', 'deployment-automation', 'version-control'],
    pipelineInitiative,
    ['Terraform', 'AWS CodePipeline', 'Amazon ECR', 'Docker'],
    'primary',
  ),
  experienceEvidence(
    'example-gitops-handoff',
    'Example GitOps handoff',
    'GitOps Handoff',
    ['continuous-delivery', 'deployment-automation', 'version-control'],
    monorepoInitiative,
    ['Kubernetes', 'Argo CD', 'Kustomize', 'GitHub Actions'],
    'primary',
  ),
  experienceEvidence(
    'example-quality-gates',
    'Example quality gates',
    'Quality Gates',
    ['continuous-integration', 'test-automation'],
    monorepoInitiative,
    ['Nx', 'TypeScript', 'GitHub Actions'],
    'primary',
  ),
  experienceEvidence(
    'example-test-suite',
    'Example automated test suite',
    'Automated Test Suite',
    ['test-automation', 'continuous-integration'],
    testingInitiative,
    ['TypeScript', 'React', 'Storybook'],
  ),
  experienceEvidence(
    'example-telemetry',
    'Example telemetry platform',
    'Telemetry Platform',
    ['monitoring-observability'],
    observabilityInitiative,
    ['Prometheus', 'Grafana', 'Kubernetes'],
    'primary',
  ),
  experienceEvidence(
    'example-cluster-operations',
    'Example cluster operations',
    'Cluster Operations',
    ['flexible-infrastructure'],
    pipelineInitiative,
    ['Kubernetes', 'Terraform', 'Helm'],
    'primary',
  ),
  experienceEvidence(
    'example-access-control',
    'Example access control',
    'Access Control',
    ['pervasive-security'],
    securityInitiative,
    ['Kubernetes', 'Terraform'],
  ),
  experienceEvidence(
    'example-short-branches',
    'Example short branch flow',
    'Short Branch Flow',
    ['trunk-based-development', 'version-control'],
    deliveryInitiative,
    ['Git', 'GitHub'],
  ),
  experienceEvidence(
    'example-documentation',
    'Example documentation system',
    'Documentation System',
    ['documentation-quality'],
    documentationInitiative,
    ['Markdown', 'Git'],
  ),
];

const skillEvidence = (
  capabilityKey: DoraCapabilityKey,
  name: string,
  supportingEvidenceIds: readonly string[],
): Evidence => ({
  id: `${capabilityKey}-skill-${name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
  title: name,
  label: name,
  type: 'skill',
  capabilityKeys: [capabilityKey],
  summary: `Synthetic ${name} evidence.`,
  technologies: [name],
  isPublic: true,
  strength: 'strong',
  supportingEvidenceIds,
});

const portfolioSkillEvidence: readonly Evidence[] = [
  ...(['continuous-delivery', 'deployment-automation'] as const).flatMap(
    (key) => [
      skillEvidence(key, 'AWS CodePipeline', ['example-pipeline-platform']),
      skillEvidence(key, 'Argo CD', ['example-gitops-handoff']),
      skillEvidence(key, 'Kubernetes', ['example-gitops-handoff']),
      skillEvidence(key, 'GitHub Actions', ['example-gitops-handoff']),
    ],
  ),
  skillEvidence('continuous-integration', 'Nx', ['example-quality-gates']),
  skillEvidence('continuous-integration', 'TypeScript', [
    'example-quality-gates',
  ]),
  skillEvidence('continuous-integration', 'GitHub Actions', [
    'example-quality-gates',
  ]),
  skillEvidence('test-automation', 'TypeScript', ['example-test-suite']),
  skillEvidence('test-automation', 'Storybook', ['example-test-suite']),
  skillEvidence('monitoring-observability', 'Prometheus', [
    'example-telemetry',
  ]),
  skillEvidence('monitoring-observability', 'Grafana', ['example-telemetry']),
  skillEvidence('flexible-infrastructure', 'Kubernetes', [
    'example-cluster-operations',
  ]),
  skillEvidence('flexible-infrastructure', 'Terraform', [
    'example-cluster-operations',
  ]),
  skillEvidence('pervasive-security', 'Terraform', ['example-access-control']),
  skillEvidence('trunk-based-development', 'Git', ['example-short-branches']),
  skillEvidence('documentation-quality', 'Markdown', ['example-documentation']),
  skillEvidence('version-control', 'Git', ['example-short-branches']),
  skillEvidence('version-control', 'GitHub', ['example-short-branches']),
  skillEvidence('version-control', 'Terraform', ['example-pipeline-platform']),
];

const portfolioCertificationEvidence: readonly Evidence[] =
  portfolioCertifications.map((certification) => ({
    id: `example-${certification.id}-certification`,
    title: certification.title,
    label: certification.title,
    type: 'certification',
    capabilityKeys: ['flexible-infrastructure'],
    date: certification.metadata.completedAt,
    endDate: certification.expiresAt,
    citationIcon: certification.citationIcon,
    certificationMetadata: certification.metadata,
    issuer: 'Example issuer',
    summary: `Synthetic ${certification.title} certification.`,
    technologies: certification.skills,
    proofUrl: certification.url,
    isPublic: true,
    strength: 'supporting',
  }));

const portfolioOtherEvidence: readonly Evidence[] = [
  {
    id: 'example-homelab',
    title: 'Example homelab',
    label: 'Homelab',
    type: 'project',
    capabilityKeys: ['flexible-infrastructure'],
    summary: 'Synthetic homelab project.',
    technologies: ['Kubernetes'],
    proofUrl: 'https://example.test/projects/homelab',
    isPublic: true,
    strength: 'supporting',
  },
  {
    id: 'example-observability-course',
    title: 'Example observability course',
    label: 'Observability Course',
    type: 'learning',
    capabilityKeys: ['monitoring-observability'],
    date: '2025-05-01',
    summary: 'Synthetic observability course.',
    technologies: ['Prometheus'],
    learningKind: 'course',
    proofUrl: 'https://example.test/courses/observability',
    isPublic: true,
    strength: 'supporting',
  },
];

const portfolioEvidence: readonly Evidence[] = [
  ...portfolioExperienceEvidence,
  ...portfolioSkillEvidence,
  ...portfolioCertificationEvidence,
  ...portfolioOtherEvidence,
];

const experience = (
  id: string,
  title: string,
  skillIds: readonly string[],
  technologies: readonly string[],
  capabilityKeys: Experience['capabilityKeys'],
  projectIds: readonly string[] = [],
): Experience => ({
  id,
  kind: 'professional',
  title,
  summary: `Synthetic summary of ${title}.`,
  narrative: [
    `First synthetic paragraph about ${title}.`,
    `Second synthetic paragraph about ${title}.`,
  ],
  role: 'Example engineer',
  period: { startedAt: '2024-02', endedAt: '2025-06' },
  environments: [{ label: 'Development' }, { label: 'Production' }],
  skillIds,
  projectIds,
  capabilityKeys,
  technologies,
  isPublic: true,
});

const portfolioExperiences: readonly Experience[] = [
  experience(
    'example-delivery-pipeline',
    'Example delivery pipeline',
    ['aws-codepipeline', 'terraform', 'amazon-ecr', 'docker'],
    ['AWS CodePipeline', 'Terraform', 'Amazon ECR', 'Docker'],
    ['continuous-delivery', 'deployment-automation'],
  ),
  experience(
    'example-monorepo',
    'Example monorepo consolidation',
    ['nx', 'typescript', 'github-actions'],
    ['Nx', 'TypeScript', 'GitHub Actions'],
    ['continuous-integration'],
  ),
  experience(
    'example-platform-operations',
    'Example platform operations',
    ['kubernetes', 'terraform', 'helm'],
    ['Kubernetes', 'Terraform', 'Helm'],
    ['flexible-infrastructure'],
    ['homelab'],
  ),
  experience(
    'example-gitops-reliability',
    'Example GitOps reliability',
    ['kubernetes', 'argo-cd', 'kustomize'],
    ['Kubernetes', 'Argo CD', 'Kustomize'],
    ['deployment-automation'],
  ),
];

const linkedSkillIds = [
  ...new Set(portfolioExperiences.flatMap(({ skillIds }) => skillIds)),
];

const roadmapNode = (
  id: string,
  title: string,
  skills: readonly string[],
  evidenceSkillTokens: readonly string[],
  extra: Partial<RoadmapNode> = {},
): RoadmapNode => ({
  id,
  title,
  description: `Synthetic roadmap description that explains the ${id} topic for tests and stories.`,
  skills,
  evidenceSkillTokens,
  coveredRoadmapConcepts: [],
  ...extra,
});

export const syntheticPortfolioDataset: Dataset = {
  version: 1,
  collections: {
    skills: portfolioSkills,
    'highlighted-skills': [
      { skillId: 'kubernetes' },
      { skillId: 'github-actions' },
      { skillId: 'nx' },
      { skillId: 'terraform' },
      { skillId: 'docker' },
    ],
    certifications: portfolioCertifications,
    experiences: portfolioExperiences,
    projects: [
      {
        id: 'dotfiles',
        title: 'example/dotfiles',
        description: 'Synthetic dotfiles project for tests and stories.',
        skills: [
          { label: 'Zsh' },
          { label: 'Bash', brandLabel: 'GNU Bash' },
          { label: 'Neovim' },
          { label: 'tmux' },
        ],
        githubUrl: 'https://example.test/projects/dotfiles',
      },
      {
        id: 'homelab',
        title: 'example/homelab',
        description: 'Synthetic homelab project for tests and stories.',
        skills: [
          { label: 'Kubernetes' },
          { label: 'Argo CD' },
          { label: 'Prometheus' },
        ],
        githubUrl: 'https://example.test/projects/homelab',
        evidenceIds: ['example-homelab'],
        capabilityKeys: ['flexible-infrastructure'],
      },
    ],
    'skill-details': linkedSkillIds.map((skillId) => ({
      skillId,
      experienceIds: portfolioExperiences
        .filter(({ skillIds }) => skillIds.includes(skillId))
        .map(({ id }) => id),
      // The browser layout check expects four experience items for Kubernetes.
      experienceEvidenceIds:
        skillId === 'kubernetes' ? ['example-cluster-operations'] : [],
      projectIds: skillId === 'kubernetes' ? ['homelab'] : [],
    })),
    initiatives: portfolioInitiatives,
    capabilities: portfolioCapabilities,
    evidence: portfolioEvidence,
    'capability-projections': portfolioCapabilities.map(
      ({ key, shortLabel }) => ({
        capabilityKey: key,
        label: shortLabel,
        evidenceIds: portfolioEvidence
          .filter(({ capabilityKeys }) => capabilityKeys.includes(key))
          .map(({ id }) => id),
        evidenceSummary: `Synthetic ${shortLabel} evidence summary.`,
      }),
    ),
    'roadmap-nodes': [
      roadmapNode(
        'learn-programming-language',
        'Learn a Programming Language',
        ['Go'],
        ['TypeScript', 'Go'],
      ),
      roadmapNode('containers', 'Containers', ['Docker'], ['Docker', 'LXC']),
      roadmapNode(
        'ci-cd-tools',
        'CI / CD Tools',
        ['Circle CI', 'GitHub Actions'],
        ['GitHub Actions'],
      ),
      roadmapNode(
        'container-orchestration',
        'Container Orchestration',
        ['Kubernetes'],
        ['Kubernetes', 'Helm'],
        {
          certifications: portfolioCertifications,
          coveredRoadmapConcepts: ['Pods'],
        },
      ),
      roadmapNode(
        'application-monitoring',
        'Application Monitoring',
        [],
        ['Prometheus'],
      ),
      roadmapNode(
        'artifact-management',
        'Artifact Management',
        ['Artifactory'],
        ['Amazon ECR', 'GitHub Packages'],
      ),
      roadmapNode('service-mesh', 'Service Mesh', ['Istio', 'Consul'], []),
      roadmapNode('cloud-design-patterns', 'Cloud Design Patterns', [], [], {
        coveredRoadmapConcepts: ['Rate Limiting', 'Retry', 'Sidecar'],
      }),
    ],
    'roadmap-gaps': [
      { nodeId: 'ci-cd-tools', recommendedItems: ['Circle CI'] },
      { nodeId: 'service-mesh', recommendedItems: ['Istio', 'Consul'] },
    ],
  },
};
