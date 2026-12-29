import { portfolioData } from '../../test-support/render-with-portfolio-data';
import { createGlobalSearchResults } from './global-search-results';

describe('createGlobalSearchResults', () => {
  it('orders result groups as certifications, skills, and projects', () => {
    const results = createGlobalSearchResults(portfolioData);

    expect([...new Set(results.map((result) => result.group))]).toEqual([
      'Certifications',
      'Skills',
      'Projects',
    ]);
  });
});
