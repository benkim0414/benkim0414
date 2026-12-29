import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { Theme } from '@astryxdesign/core';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

import { derivePortfolioData } from '../data/derive';
import { SkillAvatar } from './skill-avatar';

const { skills } = derivePortfolioData(syntheticPortfolioDataset);

const meta: Meta<typeof SkillAvatar> = {
  component: SkillAvatar,
  title: 'Components/Skills/Skill Avatar',
};

export default meta;
type Story = StoryObj<typeof SkillAvatar>;

export const Logo: Story = {
  args: {
    skill: skills[0],
  },
};

const github = skills.find((skill) => skill.id === 'github')!;

export const GitHubDark: Story = {
  args: { skill: github },
  render: (args) => (
    <Theme mode="dark" theme={neutralTheme}>
      <SkillAvatar {...args} />
    </Theme>
  ),
};

export const GitHubLight: Story = {
  args: { skill: github },
  render: (args) => (
    <Theme mode="light" theme={neutralTheme}>
      <SkillAvatar {...args} />
    </Theme>
  ),
};

export const InitialsFallback: Story = {
  args: {
    skill: {
      ...skills[0],
      iconSlug: 'missing-logo',
      name: 'Unknown Skill',
    },
  },
};
