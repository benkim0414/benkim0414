import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { SkillCard } from './skill-card';

const { skills } = derivePortfolioData(syntheticPortfolioDataset);

const kubernetes =
  skills.find((skill) => skill.id === 'kubernetes') ?? skills[0];
const typeScript =
  skills.find((skill) => skill.id === 'typescript') ?? skills[0];

const meta: Meta<typeof SkillCard> = {
  component: SkillCard,
  title: 'Components/Skills/Skill Card',
};

export default meta;
type Story = StoryObj<typeof SkillCard>;

export const WithoutCertifications: Story = {
  args: {
    skill: typeScript,
  },
};

export const WithMultipleCertifications: Story = {
  args: {
    skill: kubernetes,
  },
};

export const CompactFullWidth: Story = {
  args: {
    isFullWidth: true,
    skill: typeScript,
    variant: 'compact',
  },
  parameters: {
    viewport: {
      defaultViewport: 'mobile1',
    },
  },
};
