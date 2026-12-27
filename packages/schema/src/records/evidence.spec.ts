import { syntheticCollections } from '../fixtures/dataset.ts';
import { evidenceSchema } from './evidence.ts';

describe('evidenceSchema', () => {
  it('accepts every synthetic evidence record', () => {
    for (const evidence of syntheticCollections.evidence) {
      expect(evidenceSchema.safeParse(evidence).success).toBe(true);
    }
  });

  it('rejects an unknown evidence type', () => {
    const [evidence] = syntheticCollections.evidence;

    expect(
      evidenceSchema.safeParse({ ...evidence, type: 'unknown' }).success,
    ).toBe(false);
  });
});