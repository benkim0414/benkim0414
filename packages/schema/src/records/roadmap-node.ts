import { z } from 'zod';

import { certificationSchema } from './certification.ts';

export const roadmapNodeSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string(),
  skills: z.array(z.string().min(1)).readonly().optional(),
  certifications: z.array(certificationSchema).readonly().optional(),
  evidenceSkillTokens: z.array(z.string().min(1)).readonly().optional(),
  coveredRoadmapConcepts: z.array(z.string().min(1)).readonly().optional(),
});

export type RoadmapNode = z.infer<typeof roadmapNodeSchema>;