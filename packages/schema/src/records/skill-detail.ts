import { z } from 'zod';

export const skillDetailRecordSchema = z.object({
  skillId: z.string().min(1),
  experienceIds: z.array(z.string().min(1)).readonly(),
  experienceEvidenceIds: z.array(z.string().min(1)).readonly(),
  projectIds: z.array(z.string().min(1)).readonly(),
});

export type SkillDetailRecord = z.infer<typeof skillDetailRecordSchema>;