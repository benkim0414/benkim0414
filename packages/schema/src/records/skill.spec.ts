import { syntheticCollections } from '../fixtures/dataset.ts';
import { skillSchema } from './skill.ts';

describe('skillSchema', () => {
  it('accepts every synthetic skill', () => {
    for (const skill of syntheticCollections.skills) {
      expect(skillSchema.safeParse(skill).success).toBe(true);
    }
  });

  it('rejects a confidence outside 1 to 5', () => {
    const [skill] = syntheticCollections.skills;

    expect(
      skillSchema.safeParse({ ...skill, confidence: 6 }).success,
    ).toBe(false);
  });

  it('rejects an unknown category', () => {
    const [skill] = syntheticCollections.skills;

    expect(
      skillSchema.safeParse({ ...skill, categories: ['Unknown'] }).success,
    ).toBe(false);
  });
});