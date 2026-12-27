import {
  collectionDefinitions,
  type CollectionName,
} from '../collections.ts';
import type { Dataset, DatasetViolation } from '../dataset.ts';

const missingReference = (
  collection: string,
  recordId: string,
  field: string,
  targetCollection: string,
  targetId: string,
): DatasetViolation => ({
  rule: 'references.missing',
  collection,
  recordId,
  field,
  message: `${field} references missing ${targetCollection} record "${targetId}".`,
});

const checkReference = (
  violations: DatasetViolation[],
  collection: string,
  recordId: string,
  field: string,
  value: string,
  targetCollection: string,
  targetIds: ReadonlySet<string>,
): void => {
  if (!targetIds.has(value)) {
    violations.push(
      missingReference(collection, recordId, field, targetCollection, value),
    );
  }
};

const checkUniqueIds = (
  dataset: Dataset,
  violations: DatasetViolation[],
): void => {
  for (const definition of collectionDefinitions) {
    const collection = definition.name as CollectionName;
    const records = dataset.collections[collection] as readonly Record<
      string,
      unknown
    >[];
    const seen = new Set<string>();

    for (const record of records) {
      const id = record[definition.idField];

      if (typeof id !== 'string') {
        continue;
      }

      if (seen.has(id)) {
        violations.push({
          rule: 'references.unique-id',
          collection,
          recordId: id,
          field: definition.idField,
          message: `Duplicate ${collection} id "${id}".`,
        });
      }

      seen.add(id);
    }
  }
};

export function validateReferences(dataset: Dataset): DatasetViolation[] {
  const violations: DatasetViolation[] = [];

  checkUniqueIds(dataset, violations);

  const skillIds = new Set(
    dataset.collections.skills.map((skill) => skill.id),
  );
  const certificationIds = new Set(
    dataset.collections.certifications.map(
      (certification) => certification.id,
    ),
  );
  const experienceIds = new Set(
    dataset.collections.experiences.map((experience) => experience.id),
  );
  const projectIds = new Set(
    dataset.collections.projects.map((project) => project.id),
  );
  const evidenceIds = new Set(
    dataset.collections.evidence.map((evidence) => evidence.id),
  );
  const initiativeIds = new Set(
    dataset.collections.initiatives.map((initiative) => initiative.id),
  );
  const capabilityKeys = new Set(
    dataset.collections.capabilities.map((capability) => capability.key),
  );
  const roadmapNodeIds = new Set(
    dataset.collections['roadmap-nodes'].map((node) => node.id),
  );

  for (const highlighted of dataset.collections['highlighted-skills']) {
    checkReference(
      violations,
      'highlighted-skills',
      highlighted.skillId,
      'skillId',
      highlighted.skillId,
      'skills',
      skillIds,
    );
  }

  for (const experience of dataset.collections.experiences) {
    experience.skillIds.forEach((skillId, index) => {
      checkReference(
        violations,
        'experiences',
        experience.id,
        `skillIds[${index}]`,
        skillId,
        'skills',
        skillIds,
      );
    });
    experience.projectIds.forEach((projectId, index) => {
      checkReference(
        violations,
        'experiences',
        experience.id,
        `projectIds[${index}]`,
        projectId,
        'projects',
        projectIds,
      );
    });
    experience.capabilityKeys.forEach((capabilityKey, index) => {
      checkReference(
        violations,
        'experiences',
        experience.id,
        `capabilityKeys[${index}]`,
        capabilityKey,
        'capabilities',
        capabilityKeys,
      );
    });
    (experience.supportingEvidenceIds ?? []).forEach((evidenceId, index) => {
      checkReference(
        violations,
        'experiences',
        experience.id,
        `supportingEvidenceIds[${index}]`,
        evidenceId,
        'evidence',
        evidenceIds,
      );
    });
  }

  for (const project of dataset.collections.projects) {
    (project.evidenceIds ?? []).forEach((evidenceId, index) => {
      checkReference(
        violations,
        'projects',
        project.id,
        `evidenceIds[${index}]`,
        evidenceId,
        'evidence',
        evidenceIds,
      );
    });
    (project.capabilityKeys ?? []).forEach((capabilityKey, index) => {
      checkReference(
        violations,
        'projects',
        project.id,
        `capabilityKeys[${index}]`,
        capabilityKey,
        'capabilities',
        capabilityKeys,
      );
    });
  }

  for (const detail of dataset.collections['skill-details']) {
    checkReference(
      violations,
      'skill-details',
      detail.skillId,
      'skillId',
      detail.skillId,
      'skills',
      skillIds,
    );
    detail.experienceIds.forEach((experienceId, index) => {
      checkReference(
        violations,
        'skill-details',
        detail.skillId,
        `experienceIds[${index}]`,
        experienceId,
        'experiences',
        experienceIds,
      );
    });
    detail.experienceEvidenceIds.forEach((evidenceId, index) => {
      checkReference(
        violations,
        'skill-details',
        detail.skillId,
        `experienceEvidenceIds[${index}]`,
        evidenceId,
        'evidence',
        evidenceIds,
      );
    });
    detail.projectIds.forEach((projectId, index) => {
      checkReference(
        violations,
        'skill-details',
        detail.skillId,
        `projectIds[${index}]`,
        projectId,
        'projects',
        projectIds,
      );
    });
  }

  for (const evidence of dataset.collections.evidence) {
    evidence.capabilityKeys.forEach((capabilityKey, index) => {
      checkReference(
        violations,
        'evidence',
        evidence.id,
        `capabilityKeys[${index}]`,
        capabilityKey,
        'capabilities',
        capabilityKeys,
      );
    });
    (evidence.supportingEvidenceIds ?? []).forEach((supportId, index) => {
      checkReference(
        violations,
        'evidence',
        evidence.id,
        `supportingEvidenceIds[${index}]`,
        supportId,
        'evidence',
        evidenceIds,
      );
    });

    if (evidence.details) {
      checkReference(
        violations,
        'evidence',
        evidence.id,
        'details.initiative.id',
        evidence.details.initiative.id,
        'initiatives',
        initiativeIds,
      );
    }
  }

  for (const projection of dataset.collections['capability-projections']) {
    checkReference(
      violations,
      'capability-projections',
      projection.capabilityKey,
      'capabilityKey',
      projection.capabilityKey,
      'capabilities',
      capabilityKeys,
    );
    projection.evidenceIds.forEach((evidenceId, index) => {
      checkReference(
        violations,
        'capability-projections',
        projection.capabilityKey,
        `evidenceIds[${index}]`,
        evidenceId,
        'evidence',
        evidenceIds,
      );
    });
  }

  for (const node of dataset.collections['roadmap-nodes']) {
    (node.certifications ?? []).forEach((certification, index) => {
      checkReference(
        violations,
        'roadmap-nodes',
        node.id,
        `certifications[${index}].id`,
        certification.id,
        'certifications',
        certificationIds,
      );
    });
  }

  for (const gap of dataset.collections['roadmap-gaps']) {
    checkReference(
      violations,
      'roadmap-gaps',
      gap.nodeId,
      'nodeId',
      gap.nodeId,
      'roadmap-nodes',
      roadmapNodeIds,
    );
  }

  return violations;
}