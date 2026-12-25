import { syntheticCollections } from '../fixtures/dataset.ts';
import { roadmapGapSchema } from './roadmap-gap.ts';

describe('roadmapGapSchema', () => {
  it('accepts every synthetic roadmap gap', () => {
    for (const gap of syntheticCollections['roadmap-gaps']) {
      expect(roadmapGapSchema.safeParse(gap).success).toBe(true);
    }
  });
});