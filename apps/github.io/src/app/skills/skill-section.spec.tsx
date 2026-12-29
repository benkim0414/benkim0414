import { fireEvent, waitFor } from '@testing-library/react';

import {
  portfolioData,
  renderWithPortfolioData as render,
} from '../../test-support/render-with-portfolio-data';
import { SkillSection } from './skill-section';

const { skills } = portfolioData;

describe('SkillSection', () => {
  it('wires search filters to the presentational skill list', async () => {
    const { getAllByText, getByRole, getByText, queryByText } = render(
      <SkillSection heading="Skills" skills={skills} />,
    );

    expect(getByText(`${skills.length} results`)).toBeTruthy();

    fireEvent.change(getByRole('combobox', { name: 'Search skills' }), {
      target: { value: 'terraform' },
    });
    fireEvent.click(
      await waitFor(() => getByRole('option', { name: '"terraform"' })),
    );

    expect(getByText('Terraform')).toBeTruthy();
    expect(getAllByText('1 result')).not.toHaveLength(0);
    expect(queryByText('React')).toBeNull();
  });

  it('shows a filtered empty state when no skills match', async () => {
    const { getByRole, getByText } = render(
      <SkillSection heading="Skills" skills={skills} />,
    );

    fireEvent.change(getByRole('combobox', { name: 'Search skills' }), {
      target: { value: 'does-not-exist' },
    });
    fireEvent.click(
      await waitFor(() => getByRole('option', { name: '"does-not-exist"' })),
    );

    expect(getByText('No skills match your search.')).toBeTruthy();
  });

  it('passes through custom empty copy when no skills are supplied', () => {
    const { getByText } = render(
      <SkillSection
        emptyMessage="No profile skills yet."
        heading="Skills"
        skills={[]}
      />,
    );

    expect(getByText('No profile skills yet.')).toBeTruthy();
  });
});
