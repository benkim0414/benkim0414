import { syntheticCollections } from '../fixtures/dataset.ts';
import { highlightedSkillSchema } from './highlighted-skills.ts';

describe('highlightedSkillSchema', () => {
  it('accepts every synthetic highlighted skill', () => {
    for (const highlighted of syntheticCollections['highlighted-skills']) {
      expect(highlightedSkillSchema.safeParse(highlighted).success).toBe(true);
    }
  });
});