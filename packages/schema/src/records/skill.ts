import { z } from 'zod';

import { certificationSchema } from './certification.ts';

export const skillCategories = [
  'Language',
  'Runtime',
  'Framework',
  'Cloud',
  'Container',
  'CI/CD',
  'IaC',
  'Observability',
  'Database',
  'Build',
  'Testing',
  'Design System',
  'Tooling',
] as const;

export const skillCategorySchema = z.enum(skillCategories);

export const skillCertificationSchema = certificationSchema.omit({ id: true });

export const skillSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  description: z.string().min(1),
  categories: z.array(skillCategorySchema).min(1).readonly(),
  primaryUse: z.string().min(1),
  confidence: z.number().int().min(1).max(5),
  iconSlug: z.string().min(1),
  keywords: z.array(z.string().min(1)).readonly(),
  certifications: z.array(skillCertificationSchema).readonly().optional(),
});

export type SkillCategory = z.infer<typeof skillCategorySchema>;
export type SkillCertification = z.infer<typeof skillCertificationSchema>;
export type Skill = z.infer<typeof skillSchema>;