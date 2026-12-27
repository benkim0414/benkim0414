import * as schema from './index.ts';

describe('package entry point', () => {
  it('exports the data set schema, rules, and collections', () => {
    expect(schema.DATA_SET_VERSION).toBe(1);
    expect(schema.collectionNames).toHaveLength(12);
    expect(typeof schema.validateDataset).toBe('function');
  });
});