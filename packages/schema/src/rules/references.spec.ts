import type { Dataset } from '../dataset.ts';
import { syntheticDataset } from '../fixtures/dataset.ts';
import { validateReferences } from './references.ts';

type Mutable<T> = {
  -readonly [K in keyof T]-?: T[K] extends readonly (infer Item)[]
    ? Mutable<Item>[]
    : T[K] extends object
      ? Mutable<T[K]>
      : T[K];
};

const cloneDataset = () =>
  JSON.parse(JSON.stringify(syntheticDataset)) as Mutable<Dataset>;

describe('reference rules', () => {
  it('accepts the synthetic fixture', () => {
    expect(validateReferences(syntheticDataset)).toEqual([]);
  });

  it('reports duplicate collection ids', () => {
    const dataset = cloneDataset();
    dataset.collections.skills[1].id = 'typescript';

    expect(validateReferences(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'references.unique-id',
        collection: 'skills',
        recordId: 'typescript',
        field: 'id',
      }),
    );
  });

  it('reports a highlighted skill that does not exist', () => {
    const dataset = cloneDataset();
    dataset.collections['highlighted-skills'][0].skillId = 'missing';

    expect(validateReferences(dataset)).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'highlighted-skills',
        recordId: 'missing',
        field: 'skillId',
      }),
    );
  });

  it('reports experience references that do not exist', () => {
    const dataset = cloneDataset();
    const experience = dataset.collections.experiences[0];
    experience.skillIds[0] = 'missing-skill';
    experience.projectIds[0] = 'missing-project';
    experience.capabilityKeys[0] = 'version-control';
    experience.supportingEvidenceIds = ['missing-evidence'];

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'experiences',
        recordId: 'experience-1',
        field: 'skillIds[0]',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        field: 'projectIds[0]',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        field: 'capabilityKeys[0]',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        field: 'supportingEvidenceIds[0]',
      }),
    );
  });

  it('reports project references that do not exist', () => {
    const dataset = cloneDataset();
    const project = dataset.collections.projects[0];
    project.evidenceIds = ['missing-evidence'];
    project.capabilityKeys = ['missing-capability'];

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'projects',
        recordId: 'project-1',
        field: 'evidenceIds[0]',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        field: 'capabilityKeys[0]',
      }),
    );
  });

  it('reports skill detail references that do not exist', () => {
    const dataset = cloneDataset();
    const detail = dataset.collections['skill-details'][0];
    detail.skillId = 'missing-skill';
    detail.experienceIds[0] = 'missing-experience';
    detail.experienceEvidenceIds[0] = 'missing-evidence';
    detail.projectIds[0] = 'missing-project';

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'skill-details',
        recordId: 'missing-skill',
        field: 'skillId',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'experienceIds[0]' }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'experienceEvidenceIds[0]' }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'projectIds[0]' }),
    );
  });

  it('reports evidence references that do not exist', () => {
    const dataset = cloneDataset();
    const evidence = dataset.collections.evidence[0];
    evidence.capabilityKeys[0] = 'version-control';
    evidence.details.initiative.id = 'security-governance';
    evidence.supportingEvidenceIds = ['missing-evidence'];

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'evidence',
        recordId: 'evidence-1',
        field: 'capabilityKeys[0]',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'details.initiative.id' }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'supportingEvidenceIds[0]' }),
    );
  });

  it('reports capability projection references that do not exist', () => {
    const dataset = cloneDataset();
    const projection = dataset.collections['capability-projections'][0];
    projection.capabilityKey = 'version-control';
    projection.evidenceIds = ['missing-evidence'];

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'capability-projections',
        recordId: 'version-control',
        field: 'capabilityKey',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({ field: 'evidenceIds[0]' }),
    );
  });

  it('reports roadmap references that do not exist', () => {
    const dataset = cloneDataset();
    dataset.collections['roadmap-nodes'][0].certifications[0].id =
      'missing-certification';
    dataset.collections['roadmap-gaps'][0].nodeId = 'missing-node';

    const violations = validateReferences(dataset);

    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'roadmap-nodes',
        recordId: 'ci-cd-tools',
        field: 'certifications[0].id',
      }),
    );
    expect(violations).toContainEqual(
      expect.objectContaining({
        rule: 'references.missing',
        collection: 'roadmap-gaps',
        recordId: 'missing-node',
        field: 'nodeId',
      }),
    );
  });
});