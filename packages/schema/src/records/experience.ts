import { z } from 'zod';

import { doraCapabilityKeySchema } from './capability.ts';

export const experienceKindSchema = z.enum(['professional', 'personal']);

export const experiencePeriodSchema = z.object({
  startedAt: z.string(),
  endedAt: z.string().optional(),
});

export const experienceEnvironmentSchema = z.object({
  label: z.string().min(1),
});

export const experienceSchema = z.object({
  id: z.string().min(1),
  kind: experienceKindSchema,
  title: z.string().min(1),
  summary: z.string().min(1),
  narrative: z.array(z.string().min(1)).readonly(),
  role: z.string().min(1).optional(),
  organization: z.string().min(1).optional(),
  period: experiencePeriodSchema.optional(),
  environments: z.array(experienceEnvironmentSchema).readonly().optional(),
  skillIds: z.array(z.string().min(1)).readonly(),
  projectIds: z.array(z.string().min(1)).readonly(),
  capabilityKeys: z.array(doraCapabilityKeySchema).readonly(),
  technologies: z.array(z.string().min(1)).readonly(),
  supportingEvidenceIds: z.array(z.string().min(1)).readonly().optional(),
  proofUrl: z.string().min(1).optional(),
  isPublic: z.boolean(),
  isSensitive: z.boolean().optional(),
});

export type ExperienceKind = z.infer<typeof experienceKindSchema>;
export type ExperiencePeriod = z.infer<typeof experiencePeriodSchema>;
export type ExperienceEnvironment = z.infer<
  typeof experienceEnvironmentSchema
>;
export type Experience = z.infer<typeof experienceSchema>;