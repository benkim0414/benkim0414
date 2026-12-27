import { z } from 'zod';

import { capabilitySchema } from './records/capability.ts';
import { capabilityProjectionSchema } from './records/capability-projection.ts';
import { certificationSchema } from './records/certification.ts';
import { evidenceSchema } from './records/evidence.ts';
import { experienceSchema } from './records/experience.ts';
import { highlightedSkillSchema } from './records/highlighted-skills.ts';
import { initiativeSchema } from './records/initiative.ts';
import { projectSchema } from './records/project.ts';
import { roadmapGapSchema } from './records/roadmap-gap.ts';
import { roadmapNodeSchema } from './records/roadmap-node.ts';
import { skillSchema } from './records/skill.ts';
import { skillDetailRecordSchema } from './records/skill-detail.ts';

export const DATA_SET_VERSION = 1;

export const datasetCollectionsSchema = z.object({
  skills: z.array(skillSchema).readonly(),
  'highlighted-skills': z.array(highlightedSkillSchema).readonly(),
  certifications: z.array(certificationSchema).readonly(),
  experiences: z.array(experienceSchema).readonly(),
  projects: z.array(projectSchema).readonly(),
  'skill-details': z.array(skillDetailRecordSchema).readonly(),
  initiatives: z.array(initiativeSchema).readonly(),
  capabilities: z.array(capabilitySchema).readonly(),
  evidence: z.array(evidenceSchema).readonly(),
  'capability-projections': z.array(capabilityProjectionSchema).readonly(),
  'roadmap-nodes': z.array(roadmapNodeSchema).readonly(),
  'roadmap-gaps': z.array(roadmapGapSchema).readonly(),
});

export const datasetSchema = z.object({
  version: z.literal(DATA_SET_VERSION),
  collections: datasetCollectionsSchema,
});

export type DatasetCollections = z.infer<typeof datasetCollectionsSchema>;
export type Dataset = z.infer<typeof datasetSchema>;

export interface DatasetViolation {
  readonly rule: string;
  readonly collection: string;
  readonly recordId: string;
  readonly field: string;
  readonly message: string;
}