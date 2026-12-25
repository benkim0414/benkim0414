import { syntheticCollections } from '../fixtures/dataset.ts';
import { certificationSchema } from './certification.ts';

describe('certificationSchema', () => {
  it('accepts every synthetic certification', () => {
    for (const certification of syntheticCollections.certifications) {
      expect(certificationSchema.safeParse(certification).success).toBe(true);
    }
  });
});