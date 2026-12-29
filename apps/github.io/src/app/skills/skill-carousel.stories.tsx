import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { SkillCarousel } from './skill-carousel';

const { skills } = derivePortfolioData(syntheticPortfolioDataset);

const meta: Meta<typeof SkillCarousel> = {
  component: SkillCarousel,
  title: 'Components/Skills/Skill Carousel',
};

export default meta;
type Story = StoryObj<typeof SkillCarousel>;

export const Default: Story = {
  args: {
    skills,
  },
};

export const Empty: Story = {
  args: {
    skills: [],
  },
};
