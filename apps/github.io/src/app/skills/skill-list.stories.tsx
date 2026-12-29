import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { SkillList } from './skill-list';

const { skills } = derivePortfolioData(syntheticPortfolioDataset);

const meta: Meta<typeof SkillList> = {
  component: SkillList,
  title: 'Components/Skills/Skill List',
};

export default meta;
type Story = StoryObj<typeof SkillList>;

export const Default: Story = {
  args: {
    heading: 'Skills',
    skills,
  },
};

export const Empty: Story = {
  args: {
    heading: 'Skills',
    skills: [],
  },
};

export const FocusedResults: Story = {
  args: {
    heading: 'Infrastructure Skills',
    skills: skills.filter((skill) =>
      skill.categories.some((category) =>
        ['Cloud', 'Container', 'CI/CD', 'IaC'].includes(category),
      ),
    ),
  },
};
