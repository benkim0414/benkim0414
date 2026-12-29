import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { DevOpsCapabilityEvidenceRadar } from './devops-capability-evidence-radar';

const { capabilityScores } = derivePortfolioData(syntheticPortfolioDataset);

const meta = {
  title: 'Components/DevOps Capability Evidence/Radar',
  component: DevOpsCapabilityEvidenceRadar,
  args: {
    scores: capabilityScores,
  },
  parameters: {
    layout: 'centered',
  },
} satisfies Meta<typeof DevOpsCapabilityEvidenceRadar>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
export const Empty: Story = { args: { scores: [] } };
export const NarrowViewport: Story = {
  parameters: {
    viewport: { defaultViewport: 'mobile1' },
  },
};
