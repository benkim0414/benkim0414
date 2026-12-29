import { render, screen } from '@testing-library/react';

import { PortfolioDataSkeleton } from './portfolio-data-skeleton';

describe('PortfolioDataSkeleton', () => {
  it('names the busy content region and announces the loading state', () => {
    const { container } = render(<PortfolioDataSkeleton />);
    const main = screen.getByRole('main', { name: 'Loading portfolio data' });

    expect(main.getAttribute('aria-busy')).toBe('true');
    expect(screen.getByRole('status').textContent).toBe(
      'Loading portfolio data',
    );
    expect(
      container.querySelectorAll('.astryx-skeleton').length,
    ).toBeGreaterThan(3);
  });
});
