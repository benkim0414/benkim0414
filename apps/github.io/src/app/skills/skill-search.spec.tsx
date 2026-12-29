import { fireEvent, waitFor } from '@testing-library/react';
import type { PowerSearchFilter } from '@astryxdesign/core/PowerSearch';

import {
  portfolioData,
  renderWithPortfolioData as render,
} from '../../test-support/render-with-portfolio-data';
import { skillCategories } from './skill-list.types';
import {
  SkillSearch,
  skillMatchesFilters,
  skillMatchesQuery,
  skillSearchConfig,
} from './skill-search';

const { skills } = portfolioData;

describe('skillMatchesQuery', () => {
  it('matches by name, any category, and keyword', () => {
    const kubernetes = skills.find((skill) => skill.id === 'kubernetes');
    const terraform = skills.find((skill) => skill.id === 'terraform');

    expect(kubernetes).toBeTruthy();
    expect(terraform).toBeTruthy();
    expect(skillMatchesQuery(kubernetes!, 'kubernetes')).toBe(true);
    expect(skillMatchesQuery(kubernetes!, 'Cloud')).toBe(true);
    expect(skillMatchesQuery(terraform!, 'IaC')).toBe(true);
    expect(skillMatchesQuery(terraform!, 'provisioning')).toBe(true);
    expect(skillMatchesQuery(terraform!, 'storybook')).toBe(false);
  });
});

describe('SkillSearch', () => {
  it('renders the Astryx PowerSearch input', () => {
    const { getByRole } = render(
      <SkillSearch
        filters={[]}
        onFiltersChange={() => undefined}
        resultCount={skills.length}
      />,
    );

    expect(getByRole('combobox', { name: 'Search skills' })).toBeTruthy();
  });

  it('passes the result count to Astryx PowerSearch', () => {
    const { getByText } = render(
      <SkillSearch
        filters={[]}
        onFiltersChange={() => undefined}
        resultCount={8}
      />,
    );

    expect(getByText('8 results')).toBeTruthy();
  });

  it('replaces an earlier free-text query with the next committed query', async () => {
    let filters: ReadonlyArray<PowerSearchFilter> = [];
    const onFiltersChange = vi.fn((nextFilters) => {
      filters = nextFilters;
    });
    const { getByRole, rerender } = render(
      <SkillSearch
        filters={filters}
        onFiltersChange={onFiltersChange}
        resultCount={skills.length}
      />,
    );
    const search = getByRole('combobox', { name: 'Search skills' });

    fireEvent.change(search, { target: { value: 'terraform' } });
    fireEvent.click(
      await waitFor(() => getByRole('option', { name: '"terraform"' })),
    );
    rerender(
      <SkillSearch
        filters={filters}
        onFiltersChange={onFiltersChange}
        resultCount={1}
      />,
    );
    fireEvent.change(search, { target: { value: 'react' } });
    fireEvent.click(
      await waitFor(() => getByRole('option', { name: '"react"' })),
    );

    expect(filters).toEqual([
      {
        field: 'query',
        operator: 'contains',
        value: { type: 'string', value: 'react' },
      },
    ]);
  });
});

describe('structured category filtering', () => {
  it('declares categories as an Astryx enum field', () => {
    const categoryField = skillSearchConfig.fields.find(
      (field) => field.key === 'category',
    );

    expect(categoryField?.operators[0].value).toEqual({
      type: 'enum',
      values: skillCategories.map((category) => ({
        label: category,
        value: category,
      })),
    });
  });

  it('matches a category filter against any skill category', () => {
    const kubernetes = skills.find((skill) => skill.id === 'kubernetes');
    const filters = [
      {
        field: 'category',
        operator: 'is',
        value: { type: 'enum' as const, value: 'Cloud' },
      },
    ];

    expect(kubernetes).toBeTruthy();
    expect(skillMatchesFilters(kubernetes!, filters)).toBe(true);
  });

  it('applies category filters together with text search', () => {
    const react = skills.find((skill) => skill.id === 'react');
    const terraform = skills.find((skill) => skill.id === 'terraform');
    const filters = [
      {
        field: 'query',
        operator: 'contains',
        value: { type: 'string' as const, value: 'interface' },
      },
      {
        field: 'category',
        operator: 'is',
        value: { type: 'enum' as const, value: 'Framework' },
      },
    ];

    expect(react).toBeTruthy();
    expect(terraform).toBeTruthy();
    expect(skillMatchesFilters(react!, filters)).toBe(true);
    expect(skillMatchesFilters(terraform!, filters)).toBe(false);
  });
});
