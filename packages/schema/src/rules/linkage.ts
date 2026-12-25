import type { Dataset, DatasetViolation } from '../dataset.ts';

export function validateLinkage(dataset: Dataset): DatasetViolation[] {
  const violations: DatasetViolation[] = [];
  const experiencesById = new Map(
    dataset.collections.experiences.map((experience) => [
      experience.id,
      experience,
    ]),
  );
  const evidenceById = new Map(
    dataset.collections.evidence.map((evidence) => [evidence.id, evidence]),
  );
  const linkedExperienceIds = new Set<string>();

  for (const detail of dataset.collections['skill-details']) {
    for (const [index, experienceId] of detail.experienceIds.entries()) {
      linkedExperienceIds.add(experienceId);
      const experience = experiencesById.get(experienceId);

      if (!experience) {
        continue;
      }

      if (!experience.skillIds.includes(detail.skillId)) {
        violations.push({
          rule: 'linkage.skill-detail-experience-skill',
          collection: 'skill-details',
          recordId: detail.skillId,
          field: `experienceIds[${index}]`,
          message: `Experience "${experienceId}" does not declare skill "${detail.skillId}".`,
        });
      }
    }
  }

  for (const experience of dataset.collections.experiences) {
    if (!linkedExperienceIds.has(experience.id)) {
      violations.push({
        rule: 'linkage.experience-covered',
        collection: 'experiences',
        recordId: experience.id,
        field: 'id',
        message: `Experience "${experience.id}" is not surfaced by a skill detail record.`,
      });
    }

    (experience.supportingEvidenceIds ?? []).forEach(
      (evidenceId, index) => {
        const support = evidenceById.get(evidenceId);

        if (!support) {
          return;
        }

        if (!support.isPublic || support.isSensitive === true) {
          violations.push({
            rule: 'linkage.experience-support-public',
            collection: 'experiences',
            recordId: experience.id,
            field: `supportingEvidenceIds[${index}]`,
            message: `Supporting evidence "${evidenceId}" must be public and non-sensitive.`,
          });
        }
      },
    );
  }

  for (const evidence of dataset.collections.evidence) {
    if (evidence.type !== 'skill') {
      continue;
    }

    const supportIds = evidence.supportingEvidenceIds ?? [];

    if (supportIds.length === 0) {
      violations.push({
        rule: 'linkage.skill-support',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'supportingEvidenceIds',
        message: `Skill evidence "${evidence.id}" needs separate, public, capability-compatible, non-skill support.`,
      });
      continue;
    }

    supportIds.forEach((supportId, index) => {
      const support = evidenceById.get(supportId);

      if (!support) {
        return;
      }

      const isSeparate = support.id !== evidence.id;
      const isNonSkill = support.type !== 'skill';
      const isPublic = support.isPublic && support.isSensitive !== true;
      const isCompatible = support.capabilityKeys.some((capabilityKey) =>
        evidence.capabilityKeys.includes(capabilityKey),
      );

      if (!isSeparate || !isNonSkill || !isPublic || !isCompatible) {
        violations.push({
          rule: 'linkage.skill-support',
          collection: 'evidence',
          recordId: evidence.id,
          field: `supportingEvidenceIds[${index}]`,
          message: `Support "${supportId}" must be separate, public, capability-compatible, and non-skill.`,
        });
      }
    });
  }

  for (const projection of dataset.collections['capability-projections']) {
    const seen = new Set<string>();

    projection.evidenceIds.forEach((evidenceId, index) => {
      if (seen.has(evidenceId)) {
        violations.push({
          rule: 'linkage.projection-duplicate-evidence',
          collection: 'capability-projections',
          recordId: projection.capabilityKey,
          field: `evidenceIds[${index}]`,
          message: `Capability "${projection.capabilityKey}" lists evidence "${evidenceId}" more than once.`,
        });
      }

      seen.add(evidenceId);
      const evidence = evidenceById.get(evidenceId);

      if (!evidence) {
        return;
      }

      if (!evidence.capabilityKeys.includes(projection.capabilityKey)) {
        violations.push({
          rule: 'linkage.projection-evidence-capability',
          collection: 'capability-projections',
          recordId: projection.capabilityKey,
          field: `evidenceIds[${index}]`,
          message: `Evidence "${evidenceId}" does not support capability "${projection.capabilityKey}".`,
        });
      }
    });
  }

  return violations;
}