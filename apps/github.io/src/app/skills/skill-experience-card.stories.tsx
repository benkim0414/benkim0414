import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import { SkillExperienceCard } from './skill-experience-card-list';

const { skills, skillDetailSources } = derivePortfolioData(
  syntheticPortfolioDataset,
);
const { experiences } = skillDetailSources;

const meta: Meta<typeof SkillExperienceCard> = {
  title: 'Components/Skills/Skill Experience Card',
  component: SkillExperienceCard,
};

export default meta;

type Story = StoryObj<typeof SkillExperienceCard>;

export const AwsCiCdPipeline: Story = {
  args: {
    experience: experiences[0],
    relevantSkillLabels: getRelevantSkillLabels(experiences[0].skillIds),
  },
};

export const LongWrappingNarrative: Story = {
  args: {
    experience: {
      ...experiences[0],
      title:
        'Example delivery pipeline with an intentionally long title that wraps',
    },
    relevantSkillLabels: [
      ...getRelevantSkillLabels(experiences[0].skillIds),
      'Environment promotion',
      'Build validation',
      'Release automation',
    ],
  },
};

export const MobileCompact: Story = {
  ...LongWrappingNarrative,
  globals: {
    viewport: {
      value: 'mobile1',
      isRotated: false,
    },
  },
};

function getRelevantSkillLabels(
  skillIds: readonly string[],
): readonly string[] {
  const skillById = new Map(skills.map((skill) => [skill.id, skill.name]));

  return skillIds
    .map((skillId) => skillById.get(skillId))
    .filter((skillLabel): skillLabel is string => Boolean(skillLabel));
}
