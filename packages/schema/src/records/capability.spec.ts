import { syntheticCollections } from '../fixtures/dataset.ts';
import { capabilitySchema } from './capability.ts';

describe('capabilitySchema', () => {
  it('accepts every synthetic capability', () => {
    for (const capability of syntheticCollections.capabilities) {
      expect(capabilitySchema.safeParse(capability).success).toBe(true);
    }
  });

  it('rejects an unknown capability key', () => {
    const [capability] = syntheticCollections.capabilities;

    expect(
      capabilitySchema.safeParse({
        ...capability,
        key: 'unknown-capability',
      }).success,
    ).toBe(false);
  });
});