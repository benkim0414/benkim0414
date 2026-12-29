import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import {
  validateDataset,
  validateDatasetRules,
  validateRecord,
} from './index.ts';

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

describe('validateRecord', () => {
  it('returns the parsed record without unknown fields', () => {
    const record = syntheticDataset.collections.skills[0];

    expect(
      validateRecord('skills', { ...record, note: 'unknown field' }),
    ).toStrictEqual({ ok: true, record });
  });

  it('reports schema failures with the record id and nested field', () => {
    const record = {
      ...syntheticDataset.collections.skills[0],
      confidence: 0,
      keywords: ['typed', 1],
    };

    expect(validateRecord('skills', record)).toEqual({
      ok: false,
      violations: [
        expect.objectContaining({
          rule: 'schema',
          collection: 'skills',
          recordId: 'typescript',
          field: 'confidence',
        }),
        expect.objectContaining({
          rule: 'schema',
          collection: 'skills',
          recordId: 'typescript',
          field: 'keywords.1',
        }),
      ],
    });
  });

  it('uses the collection id field and reports a record without an id', () => {
    expect(validateRecord('highlighted-skills', {})).toEqual({
      ok: false,
      violations: [
        expect.objectContaining({
          collection: 'highlighted-skills',
          recordId: '$',
          field: 'skillId',
        }),
      ],
    });
    expect(validateRecord('skills', null)).toEqual({
      ok: false,
      violations: [expect.objectContaining({ recordId: '$', field: '$' })],
    });
  });
});

describe('validateDatasetRules', () => {
  it('reports the same rule violations as validateDataset', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].isPublic = false;
    dataset.collections.evidence[0].summary = 'See https://example.test';
    dataset.collections['highlighted-skills'][0].skillId = 'missing';

    const violations = validateDatasetRules(dataset as Dataset);

    expect(violations.length).toBeGreaterThanOrEqual(3);
    expect(violations).toEqual(validateDataset(dataset));
  });
});
