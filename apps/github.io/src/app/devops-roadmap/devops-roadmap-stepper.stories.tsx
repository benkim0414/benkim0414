import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { DevOpsRoadmapStepper } from './devops-roadmap-stepper';

const { roadmapItems } = derivePortfolioData(syntheticPortfolioDataset);

const meta = {
  title: 'Components/DevOps Roadmap/Stepper',
  component: DevOpsRoadmapStepper,
  parameters: { layout: 'padded' },
  tags: ['autodocs'],
} satisfies Meta<typeof DevOpsRoadmapStepper>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};

export const RepresentativeStates: Story = {
  args: {
    items: roadmapItems.filter(({ id }) =>
      [
        'container-orchestration',
        'artifact-management',
        'cloud-design-patterns',
      ].includes(id),
    ),
    label: 'Representative DevOps roadmap states',
  },
};
