import { datasetSchema } from '../dataset.ts';
import { validateDataset } from '../rules/index.ts';
import { doraCapabilityKeys } from '../records/capability.ts';
import { syntheticDataset, syntheticPortfolioDataset } from './dataset.ts';

describe('synthetic dataset fixture', () => {
  it('is valid against the data set schema', () => {
    expect(datasetSchema.safeParse(syntheticDataset).success).toBe(true);
  });
});

describe('synthetic portfolio dataset fixture', () => {
  it('passes the schema and each data set rule', () => {
    expect(validateDataset(syntheticPortfolioDataset)).toEqual([]);
  });

  it('gives each capability a description and projected evidence', () => {
    const { capabilities, 'capability-projections': projections } =
      syntheticPortfolioDataset.collections;

    expect(capabilities.map(({ key }) => key)).toEqual(doraCapabilityKeys);
    expect(
      projections.map(({ capabilityKey }) => capabilityKey).sort(),
    ).toEqual([...doraCapabilityKeys].sort());
    expect(projections.every(({ evidenceIds }) => evidenceIds.length > 0)).toBe(
      true,
    );
  });

  it('uses only example addresses', () => {
    const urls = JSON.stringify(syntheticPortfolioDataset).match(
      /https?:\/\/[^/"]+/g,
    );

    expect(new Set(urls)).toEqual(new Set(['https://example.test']));
  });
});
