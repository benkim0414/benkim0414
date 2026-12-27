import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import { validateDataset } from './index.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

describe('validateDataset', () => {
  it('accepts the synthetic fixture', () => {
    expect(validateDataset(syntheticDataset)).toEqual([]);
  });

  it('reports schema failures with the record id and field', () => {
    const dataset = cloneDataset();
    dataset.collections.skills[0].confidence = 0;

    expect(validateDataset(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'schema',
        collection: 'skills',
        recordId: 'typescript',
        field: 'confidence',
      }),
    );
  });

  it('runs the reference, publication, and public-safety rules together', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].isPublic = false;
    dataset.collections.evidence[0].summary =
      'Private repository name: platform';
    dataset.collections['highlighted-skills'][0].skillId = 'missing';

    const violations = validateDataset(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({ rule: 'publication.public' }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'public-safety.prohibited-pattern',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ rule: 'references.missing' }),
    );
  });
});