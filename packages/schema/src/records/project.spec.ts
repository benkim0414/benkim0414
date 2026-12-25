import { syntheticCollections } from '../fixtures/dataset.ts';
import { projectSchema } from './project.ts';

describe('projectSchema', () => {
  it('accepts every synthetic project', () => {
    for (const project of syntheticCollections.projects) {
      expect(projectSchema.safeParse(project).success).toBe(true);
    }
  });
});