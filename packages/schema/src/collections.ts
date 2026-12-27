import type { z } from 'zod';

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

export interface CollectionDefinition {
  readonly name: string;
  readonly schema: z.ZodType;
  readonly idField: string;
}

export const collectionDefinitions = [
  { name: 'skills', schema: skillSchema, idField: 'id' },
  {
    name: 'highlighted-skills',
    schema: highlightedSkillSchema,
    idField: 'skillId',
  },
  { name: 'certifications', schema: certificationSchema, idField: 'id' },
  { name: 'experiences', schema: experienceSchema, idField: 'id' },
  { name: 'projects', schema: projectSchema, idField: 'id' },
  {
    name: 'skill-details',
    schema: skillDetailRecordSchema,
    idField: 'skillId',
  },
  { name: 'initiatives', schema: initiativeSchema, idField: 'id' },
  { name: 'capabilities', schema: capabilitySchema, idField: 'key' },
  { name: 'evidence', schema: evidenceSchema, idField: 'id' },
  {
    name: 'capability-projections',
    schema: capabilityProjectionSchema,
    idField: 'capabilityKey',
  },
  { name: 'roadmap-nodes', schema: roadmapNodeSchema, idField: 'id' },
  { name: 'roadmap-gaps', schema: roadmapGapSchema, idField: 'nodeId' },
] as const satisfies readonly CollectionDefinition[];

export type CollectionName = (typeof collectionDefinitions)[number]['name'];

export const collectionNames = collectionDefinitions.map(
  ({ name }) => name,
) as readonly CollectionName[];

export function getCollectionDefinition(
  name: CollectionName,
): (typeof collectionDefinitions)[number] {
  const definition = collectionDefinitions.find(
    (candidate) => candidate.name === name,
  );

  if (!definition) {
    throw new Error(`Unknown collection: ${name}`);
  }

  return definition;
}