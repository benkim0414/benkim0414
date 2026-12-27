import { z } from 'zod';

export const highlightedSkillSchema = z.object({
  skillId: z.string().min(1),
});

export type HighlightedSkill = z.infer<typeof highlightedSkillSchema>;