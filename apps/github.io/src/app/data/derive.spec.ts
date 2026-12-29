import type { Dataset } from '@benkim0414/schema';
import { syntheticPortfolioDataset } from '@benkim0414/schema/fixtures';

import { cncfCertificationBadges } from '../certifications/cncf-certification-badges';
import { resolveSkillDetail } from '../skills/skill-detail-resolver';
import { derivePortfolioData } from './derive';

const { collections } = syntheticPortfolioDataset;

const withCollections = (
  changes: Partial<Dataset['collections']>,
): Dataset => ({
  ...syntheticPortfolioDataset,
  collections: { ...collections, ...changes },
});

describe('derivePortfolioData', () => {
  it('resolves the highlighted skills in their stored order', () => {
    const { highlightedSkills, skills } = derivePortfolioData(
      syntheticPortfolioDataset,
    );

    expect(highlightedSkills.map(({ id }) => id)).toEqual(
      collections['highlighted-skills'].map(({ skillId }) => skillId),
    );
    expect(highlightedSkills.every((skill) => skills.includes(skill))).toBe(
      true,
    );
  });

  it('computes one score for each capability projection', () => {
    const { capabilities, capabilityScores } = derivePortfolioData(
      syntheticPortfolioDataset,
    );

    expect(capabilities).toEqual(collections.capabilities);
    expect(capabilityScores.map(({ capabilityKey }) => capabilityKey)).toEqual(
      collections['capability-projections'].map(
        ({ capabilityKey }) => capabilityKey,
      ),
    );
    expect(capabilityScores.every(({ score }) => score > 0)).toBe(true);
  });

  it('gives the skill detail resolver its sources', () => {
    const { skillDetailSources } = derivePortfolioData(
      syntheticPortfolioDataset,
    );
    const resolution = resolveSkillDetail('kubernetes', skillDetailSources);

    if (resolution.status !== 'found') {
      throw new Error('Expected the synthetic Kubernetes skill.');
    }

    expect(resolution.value.projects.map(({ id }) => id)).toEqual(['homelab']);
    expect(resolution.value.experiences.length).toBeGreaterThan(0);
  });

  it('replaces each certification badge slug with the bundled badge', () => {
    const data = derivePortfolioData(syntheticPortfolioDataset);
    const expected = [
      cncfCertificationBadges.KCNA,
      cncfCertificationBadges.CKA,
      cncfCertificationBadges.CKAD,
    ];
    const icons = (items: readonly { citationIcon?: string }[] | undefined) =>
      items?.map(({ citationIcon }) => citationIcon);

    expect(icons(data.certifications)).toEqual(expected);
    expect(
      icons(data.skills.find(({ id }) => id === 'kubernetes')?.certifications),
    ).toEqual(expected);
    expect(
      icons(data.evidenceItems.filter(({ type }) => type === 'certification')),
    ).toEqual(expected);
    expect(
      icons(
        data.roadmapItems.find(({ id }) => id === 'container-orchestration')
          ?.certifications,
      ),
    ).toEqual(expected);
  });

  it.each([
    ['/src/assets/certifications/cncf/cka.png', cncfCertificationBadges.CKA],
    ['unknown-badge', undefined],
    ['constructor', undefined],
    [undefined, undefined],
  ])('maps the stored badge %s', (citationIcon, expected) => {
    const [certification] = collections.certifications;
    const data = derivePortfolioData(
      withCollections({ certifications: [{ ...certification, citationIcon }] }),
    );

    expect(data.certifications[0].citationIcon).toBe(expected);
  });

  it('rejects a highlighted skill that does not exist', () => {
    expect(() =>
      derivePortfolioData(
        withCollections({ 'highlighted-skills': [{ skillId: 'missing' }] }),
      ),
    ).toThrow('missing');
  });
});
