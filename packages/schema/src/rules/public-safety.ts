import type { Dataset, DatasetViolation } from '../dataset.ts';
import type { Evidence } from '../records/evidence.ts';

export const prohibitedPublicEvidencePatterns = [
  ['URL', /https?:\/\//i],
  ['12-digit account identifier', /\b\d{12}\b/],
  [
    'private source or repository name',
    /private[- ]?(?:source|repository)|(?:source|repository) name/i,
  ],
  ['filesystem or parameter path label', /filesystem path|parameter[- ]?path/i],
  [
    'absolute POSIX path',
    /(?:^|[^a-z0-9])\/(?!\/)[a-z0-9._~-]+(?:\/[a-z0-9._~-]+)*/i,
  ],
  [
    'drive-letter Windows path',
    /(?:^|[^a-z0-9])[a-z]:\\[^\\\s"']+(?:\\[^\\\s"']+)*/i,
  ],
  ['UNC path', /(?:^|[^a-z0-9])\\\\[^\\\s"']+\\[^\\\s"']+/i],
  [
    'employer, customer, client, organization, or business-domain language',
    /employer|customer|client|organization|business[- ]domain/i,
  ],
  [
    'internal service, workflow, module, or image name',
    /internal (?:service|workflow|module|image)(?: name)?|(?:service|workflow|module|image) name/i,
  ],
  [
    'raw personal identity',
    /raw personal identity|personal identity|person name/i,
  ],
  [
    'negative or limitation wording',
    /unversioned|over-broad authorization|(?:shared|unattributed) release identit(?:y|ies)|(?:failing|unwired) (?:regression )?suite|service-onboarding defect|worktree incompatibility|manual secret creation|manual deployment residue|authorization (?:gap|missing)|requires one manual intervention|remains manual|does not verify successful build completion|not fully measurable|deployment incident|delayed release|blast radius/i,
  ],
] as const;

const issueTrackerPattern = /\b[A-Z][A-Z0-9]+-\d+\b/;

export interface EvidenceTextField {
  readonly field: string;
  readonly value: string;
}

export function collectEvidenceText(
  evidence: Evidence,
): EvidenceTextField[] {
  return [
    { field: 'title', value: evidence.title },
    ...(evidence.label !== undefined
      ? [{ field: 'label', value: evidence.label }]
      : []),
    { field: 'summary', value: evidence.summary },
    ...(evidence.technologies ?? []).map((value, index) => ({
      field: `technologies[${index}]`,
      value,
    })),
    ...(evidence.details
      ? [
          {
            field: 'details.initiative.label',
            value: evidence.details.initiative.label,
          },
          ...evidence.details.metrics.map((metric, index) => ({
            field: `details.metrics[${index}].label`,
            value: metric.label,
          })),
          ...evidence.details.facts.map((value, index) => ({
            field: `details.facts[${index}]`,
            value,
          })),
        ]
      : []),
  ];
}

const collectStrings = (
  value: unknown,
  field: string,
): EvidenceTextField[] => {
  if (typeof value === 'string') {
    return [{ field, value }];
  }

  if (Array.isArray(value)) {
    return value.flatMap((entry, index) =>
      collectStrings(entry, `${field}[${index}]`),
    );
  }

  if (value && typeof value === 'object') {
    return Object.entries(value).flatMap(([key, entry]) =>
      collectStrings(entry, field ? `${field}.${key}` : key),
    );
  }

  return [];
};

export function validatePublicSafety(dataset: Dataset): DatasetViolation[] {
  const violations: DatasetViolation[] = [];

  for (const evidence of dataset.collections.evidence) {
    for (const { field, value } of collectEvidenceText(evidence)) {
      for (const [category, pattern] of prohibitedPublicEvidencePatterns) {
        if (pattern.test(value)) {
          violations.push({
            rule: 'public-safety.prohibited-pattern',
            collection: 'evidence',
            recordId: evidence.id,
            field,
            message: `${category}: ${value}`,
          });
        }
      }
    }
  }

  for (const experience of dataset.collections.experiences) {
    for (const [key, value] of Object.entries(experience)) {
      for (const entry of collectStrings(value, key)) {
        if (issueTrackerPattern.test(entry.value)) {
          violations.push({
            rule: 'public-safety.issue-tracker-reference',
            collection: 'experiences',
            recordId: experience.id,
            field: entry.field,
            message: `Issue-tracker reference: ${entry.value}`,
          });
        }
      }
    }
  }

  return violations;
}