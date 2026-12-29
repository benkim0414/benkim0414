import { within } from '@testing-library/react';
import { List, ListItem } from '@astryxdesign/core/List';

import {
  portfolioData,
  renderWithPortfolioData as render,
} from '../../test-support/render-with-portfolio-data';
import { SkillList } from './skill-list';

const { skills } = portfolioData;

describe('SkillList', () => {
  it('renders skill rows with category and confidence content', () => {
    const { getAllByText, getByRole, getByText } = render(
      <SkillList skills={skills} />,
    );

    expect(getByRole('region', { name: 'Skills' })).toBeTruthy();
    expect(getByRole('list')).toBeTruthy();
    expect(getByText('TypeScript')).toBeTruthy();
    expect(getAllByText('Language')).not.toHaveLength(0);
    expect(getAllByText('Confidence: Confident')).not.toHaveLength(0);
  });

  it('does not render search controls', () => {
    const { queryByRole } = render(<SkillList skills={skills} />);

    expect(queryByRole('combobox', { name: 'Search skills' })).toBeNull();
  });

  it('shows a distinct empty state when no skills are supplied', () => {
    const { getByRole, getByText, queryByText } = render(
      <SkillList skills={[]} />,
    );

    expect(getByRole('status')).toBeTruthy();
    expect(getByText('No skills have been supplied.')).toBeTruthy();
    expect(queryByText('No skills match your search.')).toBeNull();
  });

  it('uses distinct accessible headings for each instance', () => {
    const { getAllByRole } = render(
      <>
        <SkillList heading="Frontend skills" skills={skills} />
        <SkillList heading="Platform skills" skills={skills} />
      </>,
    );

    const sections = getAllByRole('region');

    expect(sections[0].getAttribute('aria-label')).toBe('Frontend skills');
    expect(sections[1].getAttribute('aria-label')).toBe('Platform skills');
  });

  it('does not render a visible heading inside the list region', () => {
    const { getByRole, queryByRole } = render(
      <SkillList heading="Skills" skills={skills} />,
    );

    const region = getByRole('region', { name: 'Skills' });
    const list = getByRole('list');

    expect(region).toBeTruthy();
    expect(list.getAttribute('aria-labelledby')).toBeNull();
    expect(queryByRole('heading', { level: 2, name: 'Skills' })).toBeNull();
  });

  it('resolves a semantic link for each skill when requested', () => {
    const typeScript = skills.find((skill) => skill.id === 'typescript');

    expect(typeScript).toBeTruthy();

    const { getByRole } = render(
      <SkillList
        getSkillHref={(skill) => `/skills/${skill.id}`}
        skills={[typeScript!]}
      />,
    );
    const link = getByRole('link', { name: /TypeScript/ });

    expect(link.getAttribute('href')).toBe('/skills/typescript');
  });

  it('keeps linked rows as direct anchors without outer divider geometry', () => {
    const { getAllByRole, getByTestId } = render(
      <>
        <SkillList
          getSkillHref={(skill) => `/skills/${skill.id}`}
          skills={skills.slice(0, 2)}
        />
        <List
          className="w-full"
          data-testid="no-divider-list"
          density="compact"
        >
          <ListItem label="Control" />
        </List>
      </>,
    );
    const list = getAllByRole('list')[0];
    const rows = within(list).getAllByRole('listitem');

    expect(list.className).toBe(getByTestId('no-divider-list').className);
    for (const row of rows) {
      const link = within(row).getByRole('link');

      expect(row.children).toHaveLength(1);
      expect(row.firstElementChild).toBe(link);
    }
  });
});
