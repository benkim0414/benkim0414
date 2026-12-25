import type { Dataset, DatasetViolation } from '../dataset.ts';

const publicViolation = (
  collection: string,
  recordId: string,
): DatasetViolation => ({
  rule: 'publication.public',
  collection,
  recordId,
  field: 'isPublic',
  message: `${collection} record "${recordId}" must be public.`,
});

const sensitiveViolation = (
  collection: string,
  recordId: string,
): DatasetViolation => ({
  rule: 'publication.not-sensitive',
  collection,
  recordId,
  field: 'isSensitive',
  message: `${collection} record "${recordId}" must not be sensitive.`,
});

export function validatePublication(dataset: Dataset): DatasetViolation[] {
  const violations: DatasetViolation[] = [];

  for (const experience of dataset.collections.experiences) {
    if (!experience.isPublic) {
      violations.push(publicViolation('experiences', experience.id));
    }

    if (experience.isSensitive === true) {
      violations.push(sensitiveViolation('experiences', experience.id));
    }

    if (experience.kind === 'professional') {
      if (experience.organization !== undefined) {
        violations.push({
          rule: 'publication.professional-organization',
          collection: 'experiences',
          recordId: experience.id,
          field: 'organization',
          message: `Professional experience "${experience.id}" must not name an organization.`,
        });
      }

      if (experience.proofUrl !== undefined) {
        violations.push({
          rule: 'publication.professional-proof-url',
          collection: 'experiences',
          recordId: experience.id,
          field: 'proofUrl',
          message: `Professional experience "${experience.id}" must not carry a proof URL.`,
        });
      }
    }
  }

  for (const evidence of dataset.collections.evidence) {
    if (!evidence.isPublic) {
      violations.push(publicViolation('evidence', evidence.id));
    }

    if (evidence.isSensitive === true) {
      violations.push(sensitiveViolation('evidence', evidence.id));
    }

    if (evidence.type !== 'experience' && evidence.type !== 'skill') {
      continue;
    }

    if (evidence.organization !== undefined) {
      violations.push({
        rule: 'publication.evidence-organization',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'organization',
        message: `Professional evidence "${evidence.id}" must not name an organization.`,
      });
    }

    if (evidence.proofUrl !== undefined) {
      violations.push({
        rule: 'publication.evidence-proof-url',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'proofUrl',
        message: `Professional evidence "${evidence.id}" must not carry a proof URL.`,
      });
    }
  }

  return violations;
}