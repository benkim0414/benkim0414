import type { Dataset } from '@benkim0414/schema';
import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';
import {
  render,
  type RenderOptions,
  type RenderResult,
} from '@testing-library/react';
import type { ReactElement } from 'react';

import { derivePortfolioData } from '../app/data/derive';
import { StaticPortfolioDataProvider } from '../app/data/portfolio-data';

/** The derived synthetic data set that `renderWithPortfolioData` supplies. */
export const portfolioData = derivePortfolioData(syntheticPortfolioDataset);

export function renderWithPortfolioData(
  ui: ReactElement,
  {
    dataset = syntheticPortfolioDataset,
    ...options
  }: Omit<RenderOptions, 'wrapper'> & { dataset?: Dataset } = {},
): RenderResult {
  return render(ui, {
    ...options,
    wrapper: ({ children }) => (
      <StaticPortfolioDataProvider dataset={dataset}>
        {children}
      </StaticPortfolioDataProvider>
    ),
  });
}
