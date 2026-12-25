import { datasetSchema } from '../dataset.ts';
import { syntheticDataset } from './dataset.ts';

describe('synthetic dataset fixture', () => {
  it('is valid against the data set schema', () => {
    expect(datasetSchema.safeParse(syntheticDataset).success).toBe(true);
  });
});