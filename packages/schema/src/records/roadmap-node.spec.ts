import { syntheticCollections } from '../fixtures/dataset.ts';
import { roadmapNodeSchema } from './roadmap-node.ts';

describe('roadmapNodeSchema', () => {
  it('accepts every synthetic roadmap node', () => {
    for (const node of syntheticCollections['roadmap-nodes']) {
      expect(roadmapNodeSchema.safeParse(node).success).toBe(true);
    }
  });
});