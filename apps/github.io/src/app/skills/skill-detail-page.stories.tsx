import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { SkillDetailPage } from './skill-detail-page';
import { resolveSkillDetail } from './skill-detail-resolver';

const { skillDetailSources } = derivePortfolioData(syntheticPortfolioDataset);
const kubernetesResolution = resolveSkillDetail(
  'kubernetes',
  skillDetailSources,
);
const reactResolution = resolveSkillDetail('react', skillDetailSources);

if (kubernetesResolution.status !== 'found') {
  throw new Error('Kubernetes skill detail must resolve for Storybook.');
}

if (reactResolution.status !== 'found') {
  throw new Error('React skill detail must resolve for Storybook.');
}

const meta: Meta<typeof SkillDetailPage> = {
  component: SkillDetailPage,
  parameters: {
    layout: 'fullscreen',
  },
  title: 'Components/Skills/Skill Detail Page',
};

export default meta;
type Story = StoryObj<typeof SkillDetailPage>;

export const EnrichedKubernetes: Story = {
  args: {
    detail: kubernetesResolution.value,
  },
  parameters: {
    viewport: {
      defaultViewport: 'responsive',
    },
  },
};

export const TabletOutline: Story = {
  args: {
    detail: kubernetesResolution.value,
  },
  parameters: {
    viewport: {
      defaultViewport: 'tablet',
    },
  },
};

export const BasicSkill: Story = {
  args: {
    detail: reactResolution.value,
  },
};
