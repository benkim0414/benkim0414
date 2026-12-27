import { syntheticCollections } from '../fixtures/dataset.ts';
import { skillDetailRecordSchema } from './skill-detail.ts';

describe('skillDetailRecordSchema', () => {
  it('accepts every synthetic skill detail record', () => {
    for (const record of syntheticCollections['skill-details']) {
      expect(skillDetailRecordSchema.safeParse(record).success).toBe(true);
    }
  });
});