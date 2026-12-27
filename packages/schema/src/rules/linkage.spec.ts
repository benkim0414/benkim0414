import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import { validateLinkage } from './linkage.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

const addCapability = (
  dataset: Mutable<Dataset>,
  key: 'continuous-delivery' | 'version-control',
) => {
  dataset.collections.capabilities.push({
    key,
    label: key,
    shortLabel: key,
    description: 'Synthetic capability for linkage checks.',
  });
};

describe('linkage rules', () => {
  it('accepts the synthetic fixture', () => {
    expect(validateLinkage(syntheticDataset)).toEqual([]);
  });

  it('reports a skill detail experience that does not declare the skill', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].skillIds = ['kubernetes'];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.skill-detail-experience-skill',
        collection: 'skill-details',
        recordId: 'typescript',
        field: 'experienceIds[0]',
      }),
    );
  });

  it('reports an experience that no skill detail record surfaces', () => {
    const dataset = cloneDataset();
    dataset.collections['skill-details'][0].experienceIds = [];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.experience-covered',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'id',
      }),
    );
  });

  it('reports skill evidence without support', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[1].supportingEvidenceIds = [];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.skill-support',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'supportingEvidenceIds',
      }),
    );
  });

  it('reports skill support that is not separate and non-skill', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[1].supportingEvidenceIds = [
      'skill-evidence-1',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.skill-support',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'supportingEvidenceIds[0]',
      }),
    );
  });

  it('reports skill support that is not public', () => {
    const dataset = cloneDataset();
    const support = {
      ...dataset.collections.evidence[0],
      id: 'evidence-private',
      isPublic: false,
    };
    dataset.collections.evidence.push(support);
    dataset.collections.evidence[1].supportingEvidenceIds = [
      'evidence-private',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.skill-support',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'supportingEvidenceIds[0]',
      }),
    );
  });

  it('reports skill support that is not capability-compatible', () => {
    const dataset = cloneDataset();
    addCapability(dataset, 'version-control');
    const support = {
      ...dataset.collections.evidence[0],
      id: 'evidence-other-capability',
      capabilityKeys: ['version-control'] as Array<'version-control'>,
    };
    dataset.collections.evidence.push(support);
    dataset.collections.evidence[1].supportingEvidenceIds = [
      'evidence-other-capability',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.skill-support',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'supportingEvidenceIds[0]',
      }),
    );
  });

  it('reports experience support that is not public', () => {
    const dataset = cloneDataset();
    const support = {
      ...dataset.collections.evidence[0],
      id: 'evidence-private',
      isPublic: false,
    };
    dataset.collections.evidence.push(support);
    dataset.collections.experiences[0].supportingEvidenceIds = [
      'evidence-private',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.experience-support-public',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'supportingEvidenceIds[0]',
      }),
    );
  });

  it('reports duplicate projection evidence', () => {
    const dataset = cloneDataset();
    dataset.collections['capability-projections'][0].evidenceIds = [
      'evidence-1',
      'evidence-1',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.projection-duplicate-evidence',
        collection: 'capability-projections',
        recordId: 'continuous-integration',
        field: 'evidenceIds[1]',
      }),
    );
  });

  it('reports projection evidence that is not capability-compatible', () => {
    const dataset = cloneDataset();
    addCapability(dataset, 'version-control');
    const support = {
      ...dataset.collections.evidence[0],
      id: 'evidence-other-capability',
      capabilityKeys: ['version-control'] as Array<'version-control'>,
    };
    dataset.collections.evidence.push(support);
    dataset.collections['capability-projections'][0].evidenceIds = [
      'evidence-other-capability',
    ];

    expect(validateLinkage(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'linkage.projection-evidence-capability',
        collection: 'capability-projections',
        recordId: 'continuous-integration',
        field: 'evidenceIds[0]',
      }),
    );
  });
});