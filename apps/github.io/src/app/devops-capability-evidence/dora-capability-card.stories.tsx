import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { DoraCapabilityCard } from './dora-capability-card';
import type { DoraCapabilityKey } from './devops-capability-evidence.types';

const { capabilities, capabilityScores, evidenceItems } = derivePortfolioData(
  syntheticPortfolioDataset,
);

function capability(key: DoraCapabilityKey) {
  const definition = capabilities.find((entry) => entry.key === key);

  if (!definition) {
    throw new Error(`Missing DORA capability definition: ${key}`);
  }

  return definition;
}

const flexibleInfrastructure = capability('flexible-infrastructure');
const deploymentAutomation = capability('deployment-automation');
const continuousIntegration = capability('continuous-integration');
const continuousDelivery = capability('continuous-delivery');
const testAutomation = capability('test-automation');
const monitoringObservability = capability('monitoring-observability');
const pervasiveSecurity = capability('pervasive-security');
const documentationQuality = capability('documentation-quality');
const versionControl = capability('version-control');
const trunkBasedDevelopment = capability('trunk-based-development');

const meta = {
  component: DoraCapabilityCard,
  title: 'Components/DevOps Capability Evidence/DORA Capability Card',
  args: {
    capability: flexibleInfrastructure,
    description: flexibleInfrastructure.description,
    evidence: evidenceItems,
    scores: capabilityScores,
  },
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof DoraCapabilityCard>;

export default meta;

type Story = StoryObj<typeof meta>;

export const FlexibleInfrastructure: Story = {};

export const MobileCompact: Story = {
  globals: {
    viewport: { value: 'mobile1', isRotated: false },
  },
};

export const DeploymentAutomation: Story = {
  args: {
    capability: deploymentAutomation,
    description: deploymentAutomation.description,
  },
};

export const ContinuousIntegration: Story = {
  args: {
    capability: continuousIntegration,
    description: continuousIntegration.description,
  },
};

export const ContinuousDelivery: Story = {
  args: {
    capability: continuousDelivery,
    description: continuousDelivery.description,
  },
};

export const TestAutomation: Story = {
  args: {
    capability: testAutomation,
    description: testAutomation.description,
  },
};

export const MonitoringAndObservability: Story = {
  args: {
    capability: monitoringObservability,
    description: monitoringObservability.description,
  },
};

export const PervasiveSecurity: Story = {
  args: {
    capability: pervasiveSecurity,
    description: pervasiveSecurity.description,
  },
};

export const DocumentationQuality: Story = {
  args: {
    capability: documentationQuality,
    description: documentationQuality.description,
  },
};

export const VersionControl: Story = {
  args: {
    capability: versionControl,
    description: versionControl.description,
  },
};

export const TrunkBasedDevelopment: Story = {
  args: {
    capability: trunkBasedDevelopment,
    description: trunkBasedDevelopment.description,
  },
};

export const WrappingStress: Story = {
  args: {
    capability: flexibleInfrastructure,
    description: flexibleInfrastructure.description,
    evidence: [
      ...evidenceItems,
      {
        id: 'storybook-extra-platform-automation',
        title: 'Platform automation review practice',
        label: 'Platform automation',
        type: 'experience',
        organization: 'Storybook fixture',
        capabilityKeys: ['flexible-infrastructure'],
        summary:
          'Storybook-only evidence item that creates a wider wrapping row for visual review.',
        technologies: ['Kubernetes', 'Terraform'],
        isPublic: true,
        strength: 'supporting',
      },
    ],
    scores: undefined,
  },
};
