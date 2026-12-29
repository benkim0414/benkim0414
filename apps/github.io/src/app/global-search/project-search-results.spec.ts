import { portfolioData } from '../../test-support/render-with-portfolio-data';
import { createProjectSearchResults } from './project-search-results';

const { projects } = portfolioData;

describe('createProjectSearchResults', () => {
  it('creates external repository destinations in the Projects group', () => {
    const [result] = createProjectSearchResults([projects[0]]);

    expect(result).toMatchObject({
      id: 'project:dotfiles',
      label: 'example/dotfiles',
      href: 'https://example.test/projects/dotfiles',
      group: 'Projects',
    });
    expect(result).not.toHaveProperty('project');
  });

  it('preserves description and project skill matching data', () => {
    const [result] = createProjectSearchResults([projects[0]]);

    expect(result.keywords).toEqual([
      projects[0].description,
      'Zsh',
      'Bash',
      'GNU Bash',
      'Neovim',
      'tmux',
    ]);
  });
});
