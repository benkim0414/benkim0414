import { syntheticDataset } from './fixtures/dataset.ts';
import {
  DATA_SET_VERSION,
  datasetSchema,
  type Dataset,
} from './dataset.ts';

describe('datasetSchema', () => {
  it('accepts the synthetic fixture and its version', () => {
    const parsed = datasetSchema.safeParse(syntheticDataset);

    expect(parsed.success).toBe(true);
    expect(DATA_SET_VERSION).toBe(1);
  });

  it('rejects a different data set version', () => {
    const invalid: Dataset = {
      ...syntheticDataset,
      version: 2 as typeof DATA_SET_VERSION,
    };

    expect(datasetSchema.safeParse(invalid).success).toBe(false);
  });
});