import { syntheticCollections } from '../fixtures/dataset.ts';
import { initiativeSchema } from './initiative.ts';

describe('initiativeSchema', () => {
  it('accepts every synthetic initiative', () => {
    for (const initiative of syntheticCollections.initiatives) {
      expect(initiativeSchema.safeParse(initiative).success).toBe(true);
    }
  });

  it('rejects an unknown initiative id', () => {
    expect(
      initiativeSchema.safeParse({ id: 'unknown', label: 'Unknown' }).success,
    ).toBe(false);
  });
});