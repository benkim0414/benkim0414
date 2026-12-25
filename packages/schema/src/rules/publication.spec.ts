import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import { validatePublication } from './publication.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

describe('publication rules', () => {
  it('accepts the synthetic fixture', () => {
    expect(validatePublication(syntheticDataset)).toEqual([]);
  });

  it('reports a non-public experience', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].isPublic = false;

    expect(validatePublication(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'publication.public',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'isPublic',
      }),
    );
  });

  it('reports a sensitive experience', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].isSensitive = true;

    expect(validatePublication(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'publication.not-sensitive',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'isSensitive',
      }),
    );
  });

  it('reports a professional experience with an organization', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].organization = 'Example organization';

    expect(validatePublication(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'publication.professional-organization',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'organization',
      }),
    );
  });

  it('reports a professional experience with a proof URL', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].proofUrl =
      'https://example.test/private-proof';

    expect(validatePublication(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'publication.professional-proof-url',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'proofUrl',
      }),
    );
  });

  it('permits a personal experience to keep an organization', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].kind = 'personal';
    dataset.collections.experiences[0].organization = 'Personal project';

    expect(validatePublication(dataset)).toEqual([]);
  });

  it('reports non-public and sensitive evidence', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].isPublic = false;
    dataset.collections.evidence[1].isSensitive = true;

    const violations = validatePublication(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'publication.public',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'isPublic',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'publication.not-sensitive',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'isSensitive',
      }),
    );
  });

  it('reports professional evidence with an organization or proof URL', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].organization = 'Example organization';
    dataset.collections.evidence[1].proofUrl =
      'https://example.test/private-proof';

    const violations = validatePublication(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'publication.evidence-organization',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'organization',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'publication.evidence-proof-url',
        collection: 'evidence',
        recordId: 'skill-evidence-1',
        field: 'proofUrl',
      }),
    );
  });

  it('permits certification and project evidence to carry public proof', () => {
    const dataset = cloneDataset();
    const certificationEvidence = {
      ...dataset.collections.evidence[0],
      id: 'certification-evidence',
      type: 'certification' as const,
      organization: 'Certification issuer',
      proofUrl: 'https://example.test/certificate',
    };
    const projectEvidence = {
      ...dataset.collections.evidence[0],
      id: 'project-evidence',
      type: 'project' as const,
      organization: 'Public project',
      proofUrl: 'https://example.test/project',
    };
    dataset.collections.evidence.push(certificationEvidence, projectEvidence);

    expect(validatePublication(dataset)).toEqual([]);
  });
});