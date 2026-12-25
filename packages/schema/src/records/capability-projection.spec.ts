import { syntheticCollections } from '../fixtures/dataset.ts';
import { capabilityProjectionSchema } from './capability-projection.ts';

describe('capabilityProjectionSchema', () => {
  it('accepts every synthetic capability projection', () => {
    for (const projection of syntheticCollections['capability-projections']) {
      expect(capabilityProjectionSchema.safeParse(projection).success).toBe(
        true,
      );
    }
  });
});