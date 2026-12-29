import { render, screen } from '@testing-library/react';
import { radarClasses } from '@mui/x-charts/RadarChart';

import { portfolioData } from '../../test-support/render-with-portfolio-data';
import { DevOpsCapabilityEvidenceRadar } from './devops-capability-evidence-radar';
import type { DoraCapabilityScore } from './devops-capability-evidence.types';

describe('DevOpsCapabilityEvidenceRadar', () => {
  it('renders the DevOps capability axes as a visual-only chart with an accessible summary', () => {
    const { container } = render(
      <DevOpsCapabilityEvidenceRadar scores={portfolioData.capabilityScores} />,
    );

    for (const label of [
      'Versioning',
      'Trunk',
      'CI',
      'Tests',
      'Security',
      'Delivery',
      'Deploys',
      'Infrastructure',
      'Observability',
      'Docs',
    ]) {
      expect(screen.getByText(label)).toBeTruthy();
    }

    expect(screen.queryByText('Continuous Delivery')).toBeNull();
    expect(screen.queryByText('Deployment Automation')).toBeNull();
    expect(screen.queryByText('Pervasive Security')).toBeNull();
    expect(
      screen.getByText(
        /Delivery 2.5 of 5, Deploys 2.5 of 5, CI 2 of 5, Tests 2 of 5, Observability 1 of 5, Infrastructure 1.5 of 5, Security 0.5 of 5, Trunk 0.5 of 5, Docs 0.5 of 5, Versioning 3.5 of 5/,
      ),
    ).toBeTruthy();

    const chart = container.querySelector('[aria-hidden="true"]');

    expect(chart).toBeTruthy();
    expect(chart?.querySelectorAll('[tabindex]').length).toBe(0);
    const gridDividerSelector = `.${radarClasses.gridDivider}`;

    expect(container.querySelectorAll(gridDividerSelector)).toHaveLength(10);
    expect(
      container.querySelectorAll(`path${gridDividerSelector}`),
    ).toHaveLength(10);
    expect(
      container.querySelectorAll(`circle${gridDividerSelector}`),
    ).toHaveLength(0);
  });

  it('renders nothing when no scores exist', () => {
    const { container } = render(<DevOpsCapabilityEvidenceRadar scores={[]} />);

    expect(container.childElementCount).toBe(0);
  });

  it('renders nothing when every caller-provided score is zero', () => {
    const zeroScores = [
      {
        capabilityKey: 'pervasive-security',
        label: 'Security',
        score: 0,
        maxScore: 5,
        evidenceIds: [],
        evidenceCounts: {},
      },
    ] satisfies readonly DoraCapabilityScore[];

    const { container } = render(
      <DevOpsCapabilityEvidenceRadar scores={zeroScores} />,
    );

    expect(container.childElementCount).toBe(0);
  });

  it('filters zero-value caller-provided scores before building radar axes', () => {
    const scores = [
      {
        capabilityKey: 'continuous-delivery',
        label: 'Delivery',
        score: 3,
        maxScore: 5,
        evidenceIds: ['delivery-summary'],
        evidenceCounts: { experience: 1 },
      },
      {
        capabilityKey: 'pervasive-security',
        label: 'Security',
        score: 0,
        maxScore: 5,
        evidenceIds: [],
        evidenceCounts: {},
      },
    ] satisfies readonly DoraCapabilityScore[];

    render(<DevOpsCapabilityEvidenceRadar scores={scores} />);

    expect(screen.getByText('Delivery')).toBeTruthy();
    expect(screen.queryByText('Security')).toBeNull();
    expect(screen.getByText(/Delivery 3 of 5/)).toBeTruthy();
  });
});
