import type { Dataset, DatasetViolation } from '../dataset.ts';
import type {
  CapabilityEvidenceMetric,
  CapabilityEvidencePeriod,
} from '../records/evidence.ts';

const calendarDate = /^(\d{4})-(\d{2})-(\d{2})$/;
const calendarMonth = /^(\d{4})-(\d{2})$/;
const dateTimePrefix = /^(\d{4}-\d{2}-\d{2})T[\s\S]+$/;
const roadmapLevelPattern = /\b(?:basic|working|strong|none)\b/i;

const isLeapYear = (year: number): boolean =>
  year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);

const daysInMonth = (year: number, month: number): number => {
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }

  return [4, 6, 9, 11].includes(month) ? 30 : 31;
};

const isValidDateParts = (
  year: number,
  month: number,
  day: number,
): boolean =>
  month >= 1 &&
  month <= 12 &&
  day >= 1 &&
  day <= daysInMonth(year, month);

export function isRealCalendarDate(value: string): boolean {
  const monthMatch = calendarMonth.exec(value);

  if (monthMatch) {
    const month = Number(monthMatch[2]);

    return month >= 1 && month <= 12;
  }

  const dateMatch = calendarDate.exec(value);

  if (dateMatch) {
    return isValidDateParts(
      Number(dateMatch[1]),
      Number(dateMatch[2]),
      Number(dateMatch[3]),
    );
  }

  const dateTimeMatch = dateTimePrefix.exec(value);

  if (dateTimeMatch) {
    return (
      isRealCalendarDate(dateTimeMatch[1]) &&
      !Number.isNaN(Date.parse(value))
    );
  }

  return false;
}

const normalizeToken = (value: string): string =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

const wordCount = (value: string): number =>
  value.trim() === '' ? 0 : value.trim().split(/\s+/).length;

const checkPeriod = (
  collection: string,
  recordId: string,
  field: string,
  period: CapabilityEvidencePeriod,
  violations: DatasetViolation[],
): void => {
  if (!isRealCalendarDate(period.startedAt)) {
    violations.push({
      rule: 'shape.calendar-date',
      collection,
      recordId,
      field: `${field}.startedAt`,
      message: `${field}.startedAt must be a real calendar date.`,
    });
  }

  if (period.endedAt === undefined) {
    return;
  }

  if (period.endedAt.trim() === '') {
    violations.push({
      rule: 'shape.non-empty-ended-at',
      collection,
      recordId,
      field: `${field}.endedAt`,
      message: `${field}.endedAt must be non-empty when present.`,
    });
    return;
  }

  if (!isRealCalendarDate(period.endedAt)) {
    violations.push({
      rule: 'shape.calendar-date',
      collection,
      recordId,
      field: `${field}.endedAt`,
      message: `${field}.endedAt must be a real calendar date.`,
    });
  }
};

const checkMetric = (
  recordId: string,
  metric: CapabilityEvidenceMetric,
  index: number,
  violations: DatasetViolation[],
): void => {
  const field = `details.metrics[${index}]`;

  if (metric.label.trim() === '') {
    violations.push({
      rule: 'shape.metric-label',
      collection: 'evidence',
      recordId,
      field: `${field}.label`,
      message: 'Metric labels must be non-empty.',
    });
  }

  if (!Number.isFinite(metric.value) || metric.value < 0) {
    violations.push({
      rule: 'shape.metric-value',
      collection: 'evidence',
      recordId,
      field: `${field}.value`,
      message: 'Metric values must be finite and non-negative.',
    });
  }

  if (!isRealCalendarDate(metric.measuredAt)) {
    violations.push({
      rule: 'shape.calendar-date',
      collection: 'evidence',
      recordId,
      field: `${field}.measuredAt`,
      message: 'Metric measurement dates must be real calendar dates.',
    });
  }

  if (metric.unit === 'percent' && metric.value > 100) {
    violations.push({
      rule: 'shape.metric-percent',
      collection: 'evidence',
      recordId,
      field: `${field}.value`,
      message: 'Percentage metric values must not exceed 100.',
    });
  }

  if (metric.denominator === undefined) {
    return;
  }

  if (!Number.isFinite(metric.denominator) || metric.denominator <= 0) {
    violations.push({
      rule: 'shape.metric-denominator',
      collection: 'evidence',
      recordId,
      field: `${field}.denominator`,
      message: 'Metric denominators must be finite and greater than zero.',
    });
    return;
  }

  if (metric.unit !== 'percent' && metric.value > metric.denominator) {
    violations.push({
      rule: 'shape.metric-value',
      collection: 'evidence',
      recordId,
      field: `${field}.value`,
      message: 'A count or duration must not exceed its denominator.',
    });
  }
};

export function validateShape(dataset: Dataset): DatasetViolation[] {
  const violations: DatasetViolation[] = [];

  for (const skill of dataset.collections.skills) {
    if (skill.primaryUse.trim() === '') {
      violations.push({
        rule: 'shape.required-text',
        collection: 'skills',
        recordId: skill.id,
        field: 'primaryUse',
        message: 'Skill primary use must be non-empty.',
      });
    }
  }

  for (const certification of dataset.collections.certifications) {
    if (!isRealCalendarDate(certification.expiresAt)) {
      violations.push({
        rule: 'shape.calendar-date',
        collection: 'certifications',
        recordId: certification.id,
        field: 'expiresAt',
        message: 'Certification expiry must be a real calendar date.',
      });
    }

    if (
      certification.metadata &&
      !isRealCalendarDate(certification.metadata.completedAt)
    ) {
      violations.push({
        rule: 'shape.calendar-date',
        collection: 'certifications',
        recordId: certification.id,
        field: 'metadata.completedAt',
        message: 'Certification completion must be a real calendar date.',
      });
    }
  }

  for (const experience of dataset.collections.experiences) {
    if (experience.period) {
      checkPeriod(
        'experiences',
        experience.id,
        'period',
        experience.period,
        violations,
      );
    }
  }

  for (const evidence of dataset.collections.evidence) {
    if (evidence.date !== undefined && !isRealCalendarDate(evidence.date)) {
      violations.push({
        rule: 'shape.calendar-date',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'date',
        message: 'Evidence dates must be real calendar dates.',
      });
    }

    if (
      evidence.endDate !== undefined &&
      !isRealCalendarDate(evidence.endDate)
    ) {
      violations.push({
        rule: 'shape.calendar-date',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'endDate',
        message: 'Evidence end dates must be real calendar dates.',
      });
    }

    if (
      evidence.certificationMetadata &&
      !isRealCalendarDate(evidence.certificationMetadata.completedAt)
    ) {
      violations.push({
        rule: 'shape.calendar-date',
        collection: 'evidence',
        recordId: evidence.id,
        field: 'certificationMetadata.completedAt',
        message: 'Certification completion must be a real calendar date.',
      });
    }

    if (evidence.details) {
      checkPeriod(
        'evidence',
        evidence.id,
        'details.period',
        evidence.details.period,
        violations,
      );

      if (evidence.details.facts.length === 0) {
        violations.push({
          rule: 'shape.facts',
          collection: 'evidence',
          recordId: evidence.id,
          field: 'details.facts',
          message: 'Structured evidence must include at least one fact.',
        });
      }

      evidence.details.metrics.forEach((metric, index) => {
        checkMetric(evidence.id, metric, index, violations);
      });

      if (
        evidence.type === 'experience' &&
        (!evidence.technologies || evidence.technologies.length === 0)
      ) {
        violations.push({
          rule: 'shape.technologies',
          collection: 'evidence',
          recordId: evidence.id,
          field: 'technologies',
          message: 'Structured experience evidence must name technologies.',
        });
      }
    }

    if (evidence.type === 'experience' && evidence.label !== undefined) {
      const words = wordCount(evidence.label);

      if (words === 0 || words > 4) {
        violations.push({
          rule: 'shape.compact-label',
          collection: 'evidence',
          recordId: evidence.id,
          field: 'label',
          message: 'Compact evidence labels must contain one to four words.',
        });
      }
    }
  }

  for (const node of dataset.collections['roadmap-nodes']) {
    const descriptionWords = wordCount(node.description);

    if (descriptionWords < 10 || descriptionWords > 20) {
      violations.push({
        rule: 'shape.roadmap-description',
        collection: 'roadmap-nodes',
        recordId: node.id,
        field: 'description',
        message: 'Roadmap descriptions must contain ten to twenty words.',
      });
    }

    const evidenceTokens = node.evidenceSkillTokens ?? [];
    const normalizedTokens = new Set(evidenceTokens.map(normalizeToken));

    evidenceTokens.forEach((token, index) => {
      if (roadmapLevelPattern.test(token)) {
        violations.push({
          rule: 'shape.skill-token-level',
          collection: 'roadmap-nodes',
          recordId: node.id,
          field: `evidenceSkillTokens[${index}]`,
          message: 'Roadmap skill tokens must not embed a level.',
        });
      }
    });

    (node.coveredRoadmapConcepts ?? []).forEach((concept, index) => {
      if (normalizedTokens.has(normalizeToken(concept))) {
        violations.push({
          rule: 'shape.roadmap-concept-duplicate',
          collection: 'roadmap-nodes',
          recordId: node.id,
          field: `coveredRoadmapConcepts[${index}]`,
          message: 'Covered concepts must not duplicate evidence skill tokens.',
        });
      }
    });
  }

  return violations;
}