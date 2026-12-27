import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import { validateShape } from './shape.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

describe('shape rules', () => {
  it('accepts the synthetic fixture', () => {
    expect(validateShape(syntheticDataset)).toEqual([]);
  });

  it('rejects an impossible evidence calendar date', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.period.startedAt = '2024-02-30';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.calendar-date',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.period.startedAt',
      }),
    );
  });

  it('rejects an empty endedAt value', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.period.endedAt = '';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.non-empty-ended-at',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.period.endedAt',
      }),
    );
  });

  it('rejects an invalid experience month', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].period = { startedAt: '2024-13' };

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.calendar-date',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'period.startedAt',
      }),
    );
  });

  it('rejects impossible certification dates', () => {
    const dataset = cloneDataset();
    dataset.collections.certifications[0].expiresAt =
      '2027-02-30T10:00:00+10:00';
    dataset.collections.certifications[0].metadata.completedAt = '2025-02-30';

    const violations = validateShape(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'shape.calendar-date',
        collection: 'certifications',
        recordId: 'cka',
        field: 'expiresAt',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'metadata.completedAt' }),
    );
  });

  it('rejects an empty metric label', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.metrics[0].label = '   ';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.metric-label',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].label',
      }),
    );
  });

  it('rejects a negative metric value', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.metrics[0].value = -1;

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.metric-value',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].value',
      }),
    );
  });

  it('rejects an impossible metric measurement date', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.metrics[0].measuredAt =
      '2026-02-30';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.calendar-date',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].measuredAt',
      }),
    );
  });

  it('rejects a percentage above 100', () => {
    const dataset = cloneDataset();
    const metric = dataset.collections.evidence[0].details.metrics[0];
    metric.unit = 'percent';
    metric.value = 101;

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.metric-percent',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].value',
      }),
    );
  });

  it('rejects a non-positive denominator', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.metrics[0].denominator = 0;

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.metric-denominator',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].denominator',
      }),
    );
  });

  it('rejects a count above its denominator', () => {
    const dataset = cloneDataset();
    const metric = dataset.collections.evidence[0].details.metrics[0];
    metric.value = 11;
    metric.denominator = 10;

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.metric-value',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.metrics[0].value',
      }),
    );
  });

  it('permits a percentage to use a sample denominator above 100', () => {
    const dataset = cloneDataset();
    const metric = dataset.collections.evidence[0].details.metrics[0];
    metric.unit = 'percent';
    metric.value = 100;
    metric.denominator = 49;

    expect(validateShape(dataset)).toEqual([]);
  });

  it('rejects empty details facts', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].details.facts = [];

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.facts',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'details.facts',
      }),
    );
  });

  it('rejects experience evidence without technologies', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].technologies = [];

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.technologies',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'technologies',
      }),
    );
  });

  it('rejects a compact evidence label longer than four words', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].label = 'One two three four five';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.compact-label',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'label',
      }),
    );
  });

  it('rejects a roadmap description outside ten to twenty words', () => {
    const dataset = cloneDataset();
    dataset.collections['roadmap-nodes'][0].description =
      'One two three four five six seven eight nine';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.roadmap-description',
        collection: 'roadmap-nodes',
        recordId: 'ci-cd-tools',
        field: 'description',
      }),
    );
  });

  it('rejects roadmap skill tokens with embedded levels', () => {
    const dataset = cloneDataset();
    dataset.collections['roadmap-nodes'][0].evidenceSkillTokens = [
      'Python basic',
    ];

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.skill-token-level',
        collection: 'roadmap-nodes',
        recordId: 'ci-cd-tools',
        field: 'evidenceSkillTokens[0]',
      }),
    );
  });

  it('rejects a covered concept that duplicates an evidence token', () => {
    const dataset = cloneDataset();
    dataset.collections['roadmap-nodes'][0].coveredRoadmapConcepts = [
      'github actions',
    ];

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.roadmap-concept-duplicate',
        collection: 'roadmap-nodes',
        recordId: 'ci-cd-tools',
        field: 'coveredRoadmapConcepts[0]',
      }),
    );
  });

  it('rejects whitespace-only required text', () => {
    const dataset = cloneDataset();
    dataset.collections.skills[0].primaryUse = '   ';

    expect(validateShape(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'shape.required-text',
        collection: 'skills',
        recordId: 'typescript',
        field: 'primaryUse',
      }),
    );
  });
});