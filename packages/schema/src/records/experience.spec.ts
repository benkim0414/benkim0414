import { syntheticCollections } from '../fixtures/dataset.ts';
import { experienceSchema } from './experience.ts';

describe('experienceSchema', () => {
  it('accepts every synthetic experience', () => {
    for (const experience of syntheticCollections.experiences) {
      expect(experienceSchema.safeParse(experience).success).toBe(true);
    }
  });

  it('rejects an unknown kind', () => {
    const [experience] = syntheticCollections.experiences;

    expect(
      experienceSchema.safeParse({ ...experience, kind: 'contract' }).success,
    ).toBe(false);
  });
});