import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import type { Experience } from '../experience/experience.types';
import { SkillExperienceCardList } from './skill-experience-card-list';

const { skills, skillDetailSources } = derivePortfolioData(
  syntheticPortfolioDataset,
);
const { experiences } = skillDetailSources;

const meta: Meta<typeof SkillExperienceCardList> = {
  title: 'Components/Skills/Skill Experience Card List',
  component: SkillExperienceCardList,
};

export default meta;

type Story = StoryObj<typeof SkillExperienceCardList>;

const listExperiences: readonly Experience[] = experiences.slice(0, 2);

export const MultipleExperiences: Story = {
  args: {
    experiences: listExperiences,
    skills,
  },
};

export const DenseList: Story = {
  args: {
    experiences: [
      ...listExperiences,
      {
        ...experiences[0],
        id: 'long-ci-cd-narrative-list-item',
        title:
          'Example delivery pipeline with an intentionally long title that wraps',
      },
    ],
    skills,
  },
};
