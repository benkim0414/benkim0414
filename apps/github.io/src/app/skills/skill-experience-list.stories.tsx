import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';

import { derivePortfolioData } from '../data/derive';
import type { CapabilityEvidenceItem } from '../devops-capability-evidence/devops-capability-evidence.types';
import { SkillExperienceList } from './skill-experience-list';

const { evidenceItems, skills } = derivePortfolioData(
  syntheticPortfolioDataset,
);

const meta: Meta<typeof SkillExperienceList> = {
  title: 'Components/Skills/Skill Experience List',
  component: SkillExperienceList,
};

export default meta;

type Story = StoryObj<typeof SkillExperienceList>;

const deploymentExperience = evidenceItems.find(
  (item) => item.id === 'example-gitops-handoff',
);

if (!deploymentExperience?.details) {
  throw new Error('Expected the deployment experience fixture.');
}

const multiFactExperience: CapabilityEvidenceItem = {
  ...deploymentExperience,
  details: {
    ...deploymentExperience.details,
    facts: [
      ...deploymentExperience.details.facts,
      'A second synthetic outcome.',
      'A third synthetic outcome with a longer sentence that can wrap.',
    ],
  },
};

export const MultipleKeyOutcomes: Story = {
  args: {
    evidence: [multiFactExperience],
    skills,
  },
};
