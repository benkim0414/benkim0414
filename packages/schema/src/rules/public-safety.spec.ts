import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import {
  collectEvidenceText,
  validatePublicSafety,
} from './public-safety.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

describe('public-safety rules', () => {
  it('accepts the synthetic fixture', () => {
    expect(validatePublicSafety(syntheticDataset)).toEqual([]);
  });

  it('reads the same evidence text fields as the current catalog tests', () => {
    expect(
      collectEvidenceText(syntheticDataset.collections.evidence[0]),
    ).toEqual(
      expect.arrayContaining([
        { field: 'title', value: 'Typed CI pipeline' },
        { field: 'label', value: 'Typed CI' },
        { field: 'summary', value: 'Built a typed CI pipeline.' },
        { field: 'technologies[0]', value: 'TypeScript' },
        {
          field: 'details.initiative.label',
          value: 'GitHub Actions monorepo migration',
        },
        { field: 'details.metrics[0].label', value: 'Pipeline runs' },
        {
          field: 'details.facts[0]',
          value: 'Built a typed CI pipeline.',
        },
      ]),
    );
  });

  it.each([
    ['URL', 'https://example.test/private'],
    ['12-digit account identifier', 'AWS account 123456789012'],
    ['private source or repository name', 'Private repository name: platform'],
    ['filesystem or parameter path label', 'Filesystem path: /workspace/app'],
    ['absolute POSIX path', '/opt/company/deploy'],
    ['drive-letter Windows path', 'C:\\company\\deploy'],
    ['UNC path', '\\\\server\\share\\deploy'],
    ['employer, customer, client, or organization', 'Customer platform'],
    ['internal service, workflow, module, or image name', 'Internal service name: orders'],
    ['raw personal identity', 'Raw personal identity: Example Person'],
    ['negative or limitation wording', 'Manual deployment residue remains'],
  ])('rejects %s', (_category, unsafeText) => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].summary = unsafeText;

    expect(validatePublicSafety(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'public-safety.prohibited-pattern',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'summary',
      }),
    );
  });

  it('permits approved affirmative phrases', () => {
    const dataset = cloneDataset();
    dataset.collections.evidence[0].summary =
      'Automated deployments completed without manual intervention.';
    dataset.collections.evidence[1].summary =
      'All inspected overlays rendered with zero build failures.';

    expect(validatePublicSafety(dataset)).toEqual([]);
  });

  it('reports an issue-tracker reference in experience text', () => {
    const dataset = cloneDataset();
    dataset.collections.experiences[0].narrative[0] =
      'Delivered the change tracked by ABC-123.';

    expect(validatePublicSafety(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'public-safety.issue-tracker-reference',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'narrative[0]',
      }),
    );
  });

  it('does not inspect certification or project proof URLs as text', () => {
    const dataset = cloneDataset();
    const certificationEvidence = {
      ...dataset.collections.evidence[0],
      id: 'certification-evidence',
      type: 'certification' as const,
      proofUrl: 'https://example.test/certificate',
    };
    dataset.collections.evidence.push(certificationEvidence);

    expect(validatePublicSafety(dataset)).toEqual([]);
  });
});