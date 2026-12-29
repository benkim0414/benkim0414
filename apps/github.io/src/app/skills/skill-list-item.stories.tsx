import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { ComponentProps } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { List } from '@astryxdesign/core/List';

import { derivePortfolioData } from '../data/derive';
import { SkillListItem } from './skill-list-item';

const { skills } = derivePortfolioData(syntheticPortfolioDataset);

const terraform = skills.find((skill) => skill.id === 'terraform');
const typeScript = skills.find((skill) => skill.id === 'typescript');

const meta: Meta<typeof SkillListItem> = {
  component: SkillListItem,
  title: 'Components/Skills/Skill List Item',
};

export default meta;
type Story = StoryObj<typeof SkillListItem>;

function SkillListItemStory(args: ComponentProps<typeof SkillListItem>) {
  return (
    <List density="compact" hasDividers>
      <SkillListItem {...args} />
    </List>
  );
}

export const Default: Story = {
  args: {
    skill: skills[0],
  },
  render: (args) => <SkillListItemStory {...args} />,
};

export const Infrastructure: Story = {
  args: {
    skill: terraform ?? skills[0],
  },
  render: (args) => <SkillListItemStory {...args} />,
};

export const LongName: Story = {
  args: {
    skill: {
      ...(typeScript ?? skills[0]),
      id: 'long-name',
      name: 'TypeScript and React Component Architecture Governance',
    },
  },
  render: (args) => <SkillListItemStory {...args} />,
};
