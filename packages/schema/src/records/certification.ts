import { z } from 'zod';

export const certificationMetadataSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  completedAt: z.string(),
});

export const certificationSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  url: z.string().min(1),
  skills: z.array(z.string().min(1)).readonly(),
  expiresAt: z.string(),
  citationIcon: z.string().min(1).optional(),
  metadata: certificationMetadataSchema.optional(),
});

export type CertificationMetadata = z.infer<
  typeof certificationMetadataSchema
>;
export type Certification = z.infer<typeof certificationSchema>;