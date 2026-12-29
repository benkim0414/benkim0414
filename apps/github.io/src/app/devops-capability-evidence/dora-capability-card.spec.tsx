import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, vi } from 'vitest';

import {
  portfolioData,
  renderWithPortfolioData as render,
} from '../../test-support/render-with-portfolio-data';
import { DoraCapabilityCard } from './dora-capability-card';
import type { CapabilityEvidenceItem } from './devops-capability-evidence.types';
import { COMPACT_SURFACE_QUERY } from '../skills/skill-table-responsive';

const { capabilities, capabilityScores, evidenceItems } = portfolioData;

const flexibleInfrastructure = capabilities.find(
  (capability) => capability.key === 'flexible-infrastructure',
);
const continuousIntegration = capabilities.find(
  (capability) => capability.key === 'continuous-integration',
);
const continuousDelivery = capabilities.find(
  (capability) => capability.key === 'continuous-delivery',
);
const deploymentAutomation = capabilities.find(
  (capability) => capability.key === 'deployment-automation',
);
const testAutomation = capabilities.find(
  (capability) => capability.key === 'test-automation',
);
const monitoringObservability = capabilities.find(
  (capability) => capability.key === 'monitoring-observability',
);
const pervasiveSecurity = capabilities.find(
  (capability) => capability.key === 'pervasive-security',
);
const documentationQuality = capabilities.find(
  (capability) => capability.key === 'documentation-quality',
);
const versionControl = capabilities.find(
  (capability) => capability.key === 'version-control',
);
const trunkBasedDevelopment = capabilities.find(
  (capability) => capability.key === 'trunk-based-development',
);

if (
  !flexibleInfrastructure ||
  !continuousIntegration ||
  !continuousDelivery ||
  !deploymentAutomation ||
  !testAutomation ||
  !monitoringObservability ||
  !pervasiveSecurity ||
  !documentationQuality ||
  !versionControl ||
  !trunkBasedDevelopment
) {
  throw new Error('Missing DORA capability fixture');
}

const originalMatchMedia = window.matchMedia;

afterEach(() => {
  window.matchMedia = originalMatchMedia;
});

function setCompactSurface(isCompact: boolean): void {
  window.matchMedia = vi.fn().mockImplementation((query: string) => ({
    matches: query === COMPACT_SURFACE_QUERY ? isCompact : false,
    media: query,
    onchange: null,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  }));
}

function evidence(
  overrides: Partial<CapabilityEvidenceItem>,
): CapabilityEvidenceItem {
  return {
    id: 'evidence',
    title: 'Evidence',
    label: 'Evidence',
    type: 'experience',
    capabilityKeys: ['continuous-integration'],
    summary: 'Public-safe DORA capability card component test evidence.',
    isPublic: true,
    strength: 'strong',
    ...overrides,
  };
}

describe('DoraCapabilityCard', () => {
  it('starts compact evidence collapsed with count badges and reveals rows on request', () => {
    setCompactSurface(true);

    render(
      <DoraCapabilityCard
        capability={flexibleInfrastructure}
        description={flexibleInfrastructure.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const disclosure = screen.getByRole('button', {
      name: 'Relevant experience 2 Certifications 3 Technical skills 2',
    });

    expect(disclosure.getAttribute('aria-expanded')).toBe('false');

    fireEvent.click(disclosure);

    expect(disclosure.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('button', { name: 'Relevant experience' })).toBe(
      disclosure,
    );
    expect(screen.getAllByText('Relevant experience')).toHaveLength(2);
    const rows = screen.getAllByTestId('dora-capability-evidence-row');

    expect(rows).toHaveLength(3);
    expect(
      screen
        .getAllByTestId('dora-capability-evidence-group-label')
        .map((label) => label.parentElement?.textContent),
    ).toEqual(['Certifications', 'Technical skills']);
    expect(
      disclosure
        .closest('[data-testid="dora-capability-card"]')
        ?.querySelectorAll('.astryx-badge'),
    ).toHaveLength(0);
  });

  it('includes learning evidence in the disclosure count', () => {
    setCompactSurface(true);

    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={[
          evidence({
            id: 'learning',
            type: 'learning',
            label: 'Delivery foundations',
          }),
        ]}
      />,
    );

    expect(screen.getByRole('button', { name: 'Learning 1' })).toBeTruthy();
    expect(screen.getByRole('list', { name: 'Learning' })).toBeTruthy();
  });

  it.each([
    [
      testAutomation,
      'Synthetic Tests evidence summary.',
      ['Quality Gates', 'Automated Test Suite'],
      ['TypeScript', 'Storybook'],
    ],
    [
      monitoringObservability,
      'Synthetic Observability evidence summary.',
      ['Telemetry Platform'],
      ['Prometheus', 'Grafana'],
    ],
    [
      pervasiveSecurity,
      'Synthetic Security evidence summary.',
      ['Access Control'],
      ['Terraform'],
    ],
    [
      documentationQuality,
      'Synthetic Docs evidence summary.',
      ['Documentation System'],
      ['Markdown'],
    ],
  ] as const)(
    'renders the evidence rows without internal dates (case %#)',
    (capability, summary, experienceLabels, skillTitles) => {
      const { container } = render(
        <DoraCapabilityCard
          capability={capability}
          description={capability.description}
          evidence={evidenceItems}
          scores={capabilityScores}
        />,
      );

      const experienceRow = screen.getByRole('list', {
        name: 'Relevant experience',
      });
      const skillRow = screen.getByRole('list', { name: 'Technical skills' });
      const rows = screen.getAllByTestId('dora-capability-evidence-row');
      const skillTokens = within(skillRow).getAllByTestId('skill-token');

      expect(screen.getByText(summary)).toBeTruthy();
      expect(rows.map((row) => row.getAttribute('data-group'))).toEqual(
        capability.key === 'monitoring-observability'
          ? ['applied', 'skills', 'learning']
          : ['applied', 'skills'],
      );
      expect(
        within(experienceRow)
          .getAllByRole('group')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(
        experienceLabels.map((label) => `Experience evidence: ${label}`),
      );
      expect(skillTokens.map((token) => token.textContent)).toEqual(
        skillTitles,
      );
      expect(
        within(skillRow)
          .getAllByRole('group')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(skillTitles.map((title) => `Skill evidence: ${title}`));
      expect(
        experienceRow.compareDocumentPosition(skillRow) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(container.textContent).not.toMatch(/\b20\d{2}-\d{2}-\d{2}\b/);
    },
  );

  it('renders the full capability title and description', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    expect(
      screen.getByRole('heading', { name: 'Continuous Integration' }),
    ).toBeTruthy();
    expect(screen.getByText(continuousIntegration.description)).toBeTruthy();
    expect(screen.getByTestId('dora-capability-card')).toBeTruthy();
  });

  it('uses the Astryx full-width card contract', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const cardSurface = screen.getByTestId(
      'dora-capability-card',
    ).parentElement;

    if (!(cardSurface instanceof HTMLElement)) {
      throw new Error('Expected the DORA capability card surface.');
    }

    expect(cardSurface.style.getPropertyValue('--x-width')).toBe('100%');
  });

  it.each([
    [
      continuousIntegration,
      continuousIntegration.description,
      'Synthetic CI evidence summary.',
    ],
    [
      continuousDelivery,
      continuousDelivery.description,
      'Synthetic Delivery evidence summary.',
    ],
  ] as const)(
    'renders the description before its experience summary with uniform prose typography (case %#)',
    (capability, description, summary) => {
      render(
        <DoraCapabilityCard
          capability={capability}
          description={description}
          evidence={evidenceItems}
          scores={capabilityScores}
        />,
      );

      const descriptionText = screen.getByText(description);
      const summaryText = screen.getByText(summary);
      const card = screen.getByTestId('dora-capability-card');

      expect(descriptionText.tagName).toBe('P');
      expect(descriptionText.getAttribute('data-type')).toBe('body');
      expect(descriptionText.getAttribute('data-color')).toBe('secondary');
      expect(summaryText.tagName).toBe('P');
      expect(summaryText.getAttribute('data-type')).toBe('body');
      expect(summaryText.getAttribute('data-color')).toBe('secondary');
      expect(
        descriptionText.compareDocumentPosition(summaryText) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(card.querySelector('blockquote')).toBeNull();
      expect(screen.queryByText(/my experience/i)).toBeNull();
    },
  );

  it('renders the Continuous Delivery experience and skill rows', () => {
    render(
      <DoraCapabilityCard
        capability={continuousDelivery}
        description={continuousDelivery.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const experienceRow = screen.getByRole('list', {
      name: 'Relevant experience',
    });
    const skillRow = screen.getByRole('list', { name: 'Technical skills' });

    expect(within(experienceRow).getAllByRole('listitem')).toHaveLength(2);
    expect(within(skillRow).getAllByRole('listitem')).toHaveLength(4);
    expect(
      within(experienceRow)
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual([
      'Experience evidence: Pipeline Platform',
      'Experience evidence: GitOps Handoff',
    ]);
  });

  it.each([
    [
      deploymentAutomation,
      deploymentAutomation.description,
      'Synthetic Deploys evidence summary.',
      [
        'Experience evidence: Pipeline Platform',
        'Experience evidence: GitOps Handoff',
      ],
      ['AWS CodePipeline', 'Argo CD', 'Kubernetes', 'GitHub Actions'],
      ['applied', 'skills'],
    ],
    [
      flexibleInfrastructure,
      flexibleInfrastructure.description,
      'Synthetic Infrastructure evidence summary.',
      ['Experience evidence: Cluster Operations', 'Project evidence: Homelab'],
      ['Kubernetes', 'Terraform'],
      ['applied', 'certifications', 'skills'],
    ],
  ] as const)(
    'renders the exact evidence rows (case %#)',
    (
      capability,
      description,
      summary,
      experienceLabels,
      skillTitles,
      expectedGroups,
    ) => {
      render(
        <DoraCapabilityCard
          capability={capability}
          description={description}
          evidence={evidenceItems}
          scores={capabilityScores}
        />,
      );

      const experienceRow = screen.getByRole('list', {
        name: 'Relevant experience',
      });
      const skillRow = screen.getByRole('list', { name: 'Technical skills' });
      const rows = screen.getAllByTestId('dora-capability-evidence-row');

      expect(screen.getByText(summary)).toBeTruthy();
      expect(rows.map((row) => row.getAttribute('data-group'))).toEqual(
        expectedGroups,
      );
      expect(within(experienceRow).getAllByRole('listitem')).toHaveLength(
        experienceLabels.length,
      );
      expect(within(skillRow).getAllByRole('listitem')).toHaveLength(
        skillTitles.length,
      );
      expect(
        within(experienceRow)
          .getAllByRole('group')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(experienceLabels);
      expect(
        within(skillRow)
          .getAllByRole('group')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(skillTitles.map((title) => `Skill evidence: ${title}`));
    },
  );

  it.each([
    [
      versionControl,
      versionControl.description,
      'Synthetic Versioning evidence summary.',
      ['Pipeline Platform', 'GitOps Handoff', 'Short Branch Flow'],
      3,
    ],
    [
      trunkBasedDevelopment,
      trunkBasedDevelopment.description,
      'Synthetic Trunk evidence summary.',
      ['Short Branch Flow'],
      1,
    ],
  ] as const)(
    'renders the evidence summary before technical skills (case %#)',
    (capability, description, summary, experienceLabels, skillCount) => {
      const { container } = render(
        <DoraCapabilityCard
          capability={capability}
          description={description}
          evidence={evidenceItems}
          scores={capabilityScores}
        />,
      );

      const experienceRow = screen.getByRole('list', {
        name: 'Relevant experience',
      });
      const skillRow = screen.getByRole('list', { name: 'Technical skills' });

      expect(screen.getByText(summary)).toBeTruthy();
      expect(experienceRow).toBeTruthy();
      expect(skillRow).toBeTruthy();
      expect(within(experienceRow).getAllByRole('listitem')).toHaveLength(
        experienceLabels.length,
      );
      expect(within(skillRow).getAllByRole('listitem')).toHaveLength(
        skillCount,
      );
      expect(
        within(experienceRow)
          .getAllByRole('group')
          .map((group) => group.getAttribute('aria-label')),
      ).toEqual(
        experienceLabels.map((label) => `Experience evidence: ${label}`),
      );
      expect(
        experienceRow.compareDocumentPosition(skillRow) &
          Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
      expect(container.textContent).not.toContain('2024-02-01');
      expect(container.textContent).not.toContain('2026-01-15');
    },
  );

  it('renders Version Control skills neutrally with known logos and fallback coverage', () => {
    render(
      <DoraCapabilityCard
        capability={versionControl}
        description={versionControl.description}
        evidence={['GitHub', 'AWS CodePipeline', 'Conventional Commits'].map(
          (title) =>
            evidence({
              id: title,
              title,
              label: undefined,
              type: 'skill',
              capabilityKeys: ['version-control'],
            }),
        )}
      />,
    );

    const skillRow = screen.getByRole('list', { name: 'Technical skills' });
    const skillTokens = within(skillRow).getAllByTestId('skill-token');
    expect(skillTokens).toHaveLength(3);
    expect(
      screen.getByRole('group', { name: 'Skill evidence: GitHub' }),
    ).toBeTruthy();
    expect(
      screen.getByRole('group', { name: 'Skill evidence: AWS CodePipeline' }),
    ).toBeTruthy();
    expect(
      screen
        .getByText('GitHub')
        .closest('[data-testid="skill-token"]')
        ?.querySelector('path')
        ?.getAttribute('fill'),
    ).toBe('#181717');
    expect(
      screen
        .getByText('AWS CodePipeline')
        .closest('[data-testid="skill-token"]')
        ?.querySelector('img')
        ?.getAttribute('src'),
    ).toMatch(/assets\/.*\.svg/);
    expect(
      screen
        .getByText('Conventional Commits')
        .closest('[data-testid="skill-token"]')
        ?.getAttribute('style'),
    ).toBeNull();
    expect(
      screen
        .getByText('Conventional Commits')
        .closest('[data-testid="skill-token"]')
        ?.querySelector('path')
        ?.getAttribute('fill'),
    ).toBe('#FE5196');
    expect(
      skillTokens.every((token) => token.getAttribute('style') === null),
    ).toBe(true);
  });

  it('does not render a summary for capabilities without one', () => {
    const description = flexibleInfrastructure.description;

    render(
      <DoraCapabilityCard
        capability={flexibleInfrastructure}
        description={description}
        evidence={evidenceItems}
        scores={undefined}
      />,
    );

    const card = screen.getByTestId('dora-capability-card');
    const prose = card.querySelectorAll(
      'p[data-type="body"][data-color="secondary"]',
    );

    expect(prose).toHaveLength(1);
    expect(prose.item(0).textContent).toBe(description);
    expect(card.querySelector('blockquote')).toBeNull();
  });

  it('labels certification evidence between experience and technical skills', () => {
    render(
      <DoraCapabilityCard
        capability={flexibleInfrastructure}
        description={flexibleInfrastructure.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const rows = screen.getAllByTestId('dora-capability-evidence-row');
    const experienceRow = screen.getByRole('list', {
      name: 'Relevant experience',
    });
    const certificationRow = screen.getByRole('list', {
      name: 'Certifications',
    });
    const skillRow = screen.getByRole('list', { name: 'Technical skills' });

    expect(rows).toHaveLength(3);
    expect(rows.map((row) => row.getAttribute('data-group'))).toEqual([
      'applied',
      'certifications',
      'skills',
    ]);
    expect(screen.getAllByText('Relevant experience')).toHaveLength(2);
    expect(screen.getByText('Certifications')).toBeTruthy();
    expect(screen.getByText('Technical skills')).toBeTruthy();
    expect(screen.queryByText('Learning')).toBeNull();

    expect(certificationRow).toBe(rows[1]);
    expect(
      within(certificationRow)
        .getAllByRole('doc-noteref')
        .map((citation) => citation.textContent),
    ).toEqual(['KCNA', 'CKA', 'CKAD']);
    expect(
      experienceRow.compareDocumentPosition(certificationRow) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
    expect(
      certificationRow.compareDocumentPosition(skillRow) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBeTruthy();
  });

  it('omits the certification row for unaffected capabilities', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    expect(screen.queryByRole('list', { name: 'Certifications' })).toBeNull();
  });

  it('delegates evidence rendering to CapabilityEvidence', () => {
    render(
      <DoraCapabilityCard
        capability={flexibleInfrastructure}
        description={flexibleInfrastructure.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    expect(screen.getAllByTestId('skill-token')).toHaveLength(2);
    expect(
      screen.getByRole('group', { name: 'Skill evidence: Kubernetes' }),
    ).toBeTruthy();
    expect(
      screen.queryByRole('group', {
        name: 'Certification evidence: Kubernetes cert',
      }),
    ).toBeNull();
    expect(
      screen.queryByRole('group', { name: 'Learning evidence: Workloads' }),
    ).toBeNull();
  });

  it('uses curated score order within each evidence group', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const appliedRow = screen.getByRole('list', {
      name: 'Relevant experience',
    });
    const skillRow = screen.getByRole('list', { name: 'Technical skills' });

    expect(within(appliedRow).getAllByRole('listitem')).toHaveLength(2);
    expect(within(skillRow).getAllByRole('listitem')).toHaveLength(3);
    expect(appliedRow.getAttribute('data-group')).toBe('applied');
    expect(skillRow.getAttribute('data-group')).toBe('skills');

    expect(
      within(appliedRow)
        .getAllByRole('group')
        .map((group) => group.getAttribute('aria-label')),
    ).toEqual([
      'Experience evidence: Quality Gates',
      'Experience evidence: Automated Test Suite',
    ]);
  });

  it('falls back to capability key filtering when scores are omitted', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={[
          evidence({
            id: 'ci',
            label: 'CI',
            capabilityKeys: ['continuous-integration'],
          }),
          evidence({
            id: 'version-control',
            label: 'Versioning',
            capabilityKeys: ['version-control'],
          }),
        ]}
      />,
    );

    const row = screen.getByRole('list', { name: 'Relevant experience' });

    expect(row.getAttribute('data-group')).toBe('applied');
    expect(
      within(row).getByRole('group', { name: 'Experience evidence: CI' }),
    ).toBeTruthy();
    expect(
      within(row).queryByRole('group', {
        name: 'Experience evidence: Versioning',
      }),
    ).toBeNull();
  });

  it('marks evidence rows as wrapping lists', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={evidenceItems}
        scores={capabilityScores}
      />,
    );

    const row = screen.getByRole('list', { name: 'Relevant experience' });

    expect(row.getAttribute('data-wrap')).toBe('true');
    expect(screen.getByRole('list', { name: 'Relevant experience' })).toBe(row);
  });

  it('omits evidence rows when no evidence matches', () => {
    render(
      <DoraCapabilityCard
        capability={continuousIntegration}
        description={continuousIntegration.description}
        evidence={[]}
        scores={[]}
      />,
    );

    expect(screen.queryByTestId('dora-capability-evidence-row')).toBeNull();
    expect(screen.queryByText('Relevant experience')).toBeNull();
    expect(screen.queryByText('Certifications')).toBeNull();
    expect(screen.queryByText('Technical skills')).toBeNull();
  });
});
