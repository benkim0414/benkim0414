import { z } from 'zod';

export const capabilityEvidenceInitiativeIds = [
  'aws-codepipeline-platform',
  'github-actions-monorepo',
  'delivery-repository-practices',
  'automated-testing-practices',
  'observability-platform',
  'security-governance',
  'documentation-system',
] as const;

export const initiativeIdSchema = z.enum(capabilityEvidenceInitiativeIds);

export const initiativeSchema = z.object({
  id: initiativeIdSchema,
  label: z.string().min(1),
});

export type CapabilityEvidenceInitiativeId = z.infer<
  typeof initiativeIdSchema
>;
export type Initiative = z.infer<typeof initiativeSchema>;