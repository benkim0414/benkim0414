import { z } from 'zod';

import { certificationMetadataSchema } from './certification.ts';
import { doraCapabilityKeySchema } from './capability.ts';
import { initiativeSchema } from './initiative.ts';

export const evidenceTypeSchema = z.enum([
  'skill',
  'learning',
  'experience',
  'education',
  'certification',
  'project',
]);

export const learningEvidenceKindSchema = z.enum([
  'course',
  'article',
  'book',
  'docs',
  'lab',
]);

export const evidenceStrengthSchema = z.enum([
  'supporting',
  'strong',
  'primary',
]);

export const capabilityEvidencePeriodSchema = z.object({
  startedAt: z.string(),
  endedAt: z.string().optional(),
});

export const capabilityEvidenceMetricSchema = z.object({
  label: z.string(),
  value: z.number(),
  unit: z.enum(['count', 'percent', 'seconds']),
  measuredAt: z.string(),
  denominator: z.number().optional(),
});

export const capabilityEvidenceDetailsSchema = z.object({
  initiative: initiativeSchema,
  period: capabilityEvidencePeriodSchema,
  metrics: z.array(capabilityEvidenceMetricSchema).readonly(),
  facts: z.array(z.string().min(1)).readonly(),
});

export const evidenceSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  label: z.string().min(1).optional(),
  type: evidenceTypeSchema,
  capabilityKeys: z.array(doraCapabilityKeySchema).readonly(),
  date: z.string().optional(),
  endDate: z.string().optional(),
  citationIcon: z.string().min(1).optional(),
  certificationMetadata: certificationMetadataSchema.optional(),
  issuer: z.string().min(1).optional(),
  organization: z.string().min(1).optional(),
  summary: z.string().min(1),
  details: capabilityEvidenceDetailsSchema.optional(),
  technologies: z.array(z.string().min(1)).readonly().optional(),
  learningKind: learningEvidenceKindSchema.optional(),
  proofUrl: z.string().min(1).optional(),
  isPublic: z.boolean(),
  isSensitive: z.boolean().optional(),
  strength: evidenceStrengthSchema,
  supportingEvidenceIds: z.array(z.string().min(1)).readonly().optional(),
});

export type EvidenceType = z.infer<typeof evidenceTypeSchema>;
export type LearningEvidenceKind = z.infer<typeof learningEvidenceKindSchema>;
export type EvidenceStrength = z.infer<typeof evidenceStrengthSchema>;
export type CapabilityEvidencePeriod = z.infer<
  typeof capabilityEvidencePeriodSchema
>;
export type CapabilityEvidenceMetric = z.infer<
  typeof capabilityEvidenceMetricSchema
>;
export type CapabilityEvidenceDetails = z.infer<
  typeof capabilityEvidenceDetailsSchema
>;
export type Evidence = z.infer<typeof evidenceSchema>;