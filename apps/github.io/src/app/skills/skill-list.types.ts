import type { Skill as SkillRecord } from '@benkim0414/schema';

export { skillCategories } from '@benkim0414/schema';
export type { SkillCategory, SkillCertification } from '@benkim0414/schema';

/** The schema accepts only the integers from 1 to 5. */
export interface Skill extends SkillRecord {
  confidence: 1 | 2 | 3 | 4 | 5;
}

export type SkillSurfaceVariant = 'default' | 'compact';

export interface SkillListProps {
  skills: readonly Skill[];
  heading?: string;
  emptyMessage?: string;
  isHeadingHidden?: boolean;
  variant?: SkillSurfaceVariant;
  getSkillHref?: (skill: Skill) => string | undefined;
}
