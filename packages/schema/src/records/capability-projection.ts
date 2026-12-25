import { z } from 'zod';

import { doraCapabilityKeySchema } from './capability.ts';

export const capabilityProjectionSchema = z.object({
  capabilityKey: doraCapabilityKeySchema,
  label: z.string().min(1),
  evidenceIds: z.array(z.string().min(1)).readonly(),
  evidenceSummary: z.string().min(1).optional(),
});

export type CapabilityProjection = z.infer<typeof capabilityProjectionSchema>;