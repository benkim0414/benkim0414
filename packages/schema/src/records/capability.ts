import { z } from 'zod';

export const doraCapabilityKeys = [
  'continuous-delivery',
  'deployment-automation',
  'continuous-integration',
  'test-automation',
  'monitoring-observability',
  'flexible-infrastructure',
  'pervasive-security',
  'trunk-based-development',
  'documentation-quality',
  'version-control',
] as const;

export const doraCapabilityKeySchema = z.enum(doraCapabilityKeys);

export const capabilitySchema = z.object({
  key: doraCapabilityKeySchema,
  label: z.string().min(1),
  shortLabel: z.string().min(1),
  description: z.string().min(1),
});

export type DoraCapabilityKey = z.infer<typeof doraCapabilityKeySchema>;
export type Capability = z.infer<typeof capabilitySchema>;