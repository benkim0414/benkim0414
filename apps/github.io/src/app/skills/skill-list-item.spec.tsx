import { HStack } from '@astryxdesign/core/Layout';
import { ListItem } from '@astryxdesign/core/List';

import {
  portfolioData,
  renderWithPortfolioData as render,
} from '../../test-support/render-with-portfolio-data';
import { SkillListItem } from './skill-list-item';

const { skills } = portfolioData;

describe('SkillListItem', () => {
  it('renders a skill row with avatar, category, and confidence', () => {
    const typeScript = skills.find((skill) => skill.id === 'typescript');

    expect(typeScript).toBeTruthy();

    const { container, getByRole, getByText } = render(
      <SkillListItem skill={typeScript!} />,
    );
    const avatar = getByRole('img', { name: 'TypeScript' });

    expect(container.querySelector('img')).toBeTruthy();
    expect(avatar.getAttribute('data-size')).toBe('sm');
    expect(getByText('TypeScript')).toBeTruthy();
    expect(getByText('Language')).toBeTruthy();
    expect(getByText('Confidence: Proven')).toBeTruthy();
  });

  it('renders compact rows without category badges', () => {
    const typeScript = skills.find((skill) => skill.id === 'typescript');

    expect(typeScript).toBeTruthy();

    const { getByText, queryByText } = render(
      <SkillListItem skill={typeScript!} variant="compact" />,
    );

    expect(getByText('TypeScript')).toBeTruthy();
    expect(queryByText('Language')).toBeNull();
    expect(getByText('Confidence: Proven')).toBeTruthy();
  });

  it('uses the Astryx row link contract when href is supplied', () => {
    const typeScript = skills.find((skill) => skill.id === 'typescript');

    expect(typeScript).toBeTruthy();

    const { container, getByRole, getByTestId, getByText, queryByRole } =
      render(
        <>
          <SkillListItem href="/skills/typescript" skill={typeScript!} />
          <ListItem
            data-testid="default-linked-row"
            href="/control"
            label="Control"
          />
          <HStack
            data-testid="padded-link-content"
            gap={2}
            paddingBlock={2}
            paddingInline={2}
            vAlign="center"
            width="100%"
          />
        </>,
      );
    const link = getByRole('link', {
      name: 'TypeScript Language Self-rated confidence: Proven',
    });
    const row = link.closest('li');
    const linkContent = link.firstElementChild?.firstElementChild;
    const category = getByText('Language');
    const confidence = getByText('Confidence: Proven');

    expect(link.getAttribute('href')).toBe('/skills/typescript');
    expect(row).not.toBeNull();
    expect(link.parentElement).toBe(row);
    expect(row?.className).not.toBe(
      getByTestId('default-linked-row').className,
    );
    expect(linkContent?.className).toBe(
      getByTestId('padded-link-content').className,
    );
    expect(queryByRole('img', { name: 'TypeScript' })).toBeNull();
    expect(
      container.querySelector('[data-size="sm"][aria-hidden="true"]'),
    ).toBeTruthy();
    expect(link.contains(category)).toBe(true);
    expect(link.contains(confidence)).toBe(true);
    expect(link.querySelectorAll('a, button')).toHaveLength(0);
  });

  it('remains a static Astryx row when href is omitted', () => {
    const typeScript = skills.find((skill) => skill.id === 'typescript');

    expect(typeScript).toBeTruthy();

    const { queryByRole } = render(<SkillListItem skill={typeScript!} />);

    expect(queryByRole('link')).toBeNull();
  });
});
