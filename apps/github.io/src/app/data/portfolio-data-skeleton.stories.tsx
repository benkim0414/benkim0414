import type { Meta, StoryObj } from '@storybook/react-vite';

import { PortfolioDataSkeleton } from './portfolio-data-skeleton';

const meta = {
  component: PortfolioDataSkeleton,
  parameters: { layout: 'fullscreen' },
  title: 'Components/Pages/Portfolio Data Skeleton',
} satisfies Meta<typeof PortfolioDataSkeleton>;

export default meta;
type Story = StoryObj<typeof meta>;

export const Default: Story = {};
