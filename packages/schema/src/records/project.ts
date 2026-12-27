import { z } from 'zod';

export const projectSkillSchema = z.object({
  label: z.string().min(1),
  brandLabel: z.string().min(1).optional(),
});

export const projectSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  description: z.string().min(1),
  skills: z.array(projectSkillSchema).readonly(),
  githubUrl: z.string().min(1),
  evidenceIds: z.array(z.string().min(1)).readonly().optional(),
  capabilityKeys: z.array(z.string().min(1)).readonly().optional(),
});

export type ProjectSkill = z.infer<typeof projectSkillSchema>;
export type Project = z.infer<typeof projectSchema>;