import type { CollectionName } from '../../collections.ts';
import { capabilityMapper } from './capability.ts';
import { capabilityProjectionMapper } from './capability-projection.ts';
import { certificationMapper } from './certification.ts';
import { evidenceMapper } from './evidence.ts';
import { experienceMapper } from './experience.ts';
import { highlightedSkillMapper } from './highlighted-skills.ts';
import { initiativeMapper } from './initiative.ts';
import { projectMapper } from './project.ts';
import { roadmapGapMapper } from './roadmap-gap.ts';
import { roadmapNodeMapper } from './roadmap-node.ts';
import { skillMapper } from './skill.ts';
import { skillDetailMapper } from './skill-detail.ts';
import type { CollectionMapper, CollectionRecord } from './types.ts';

export const collectionMappers = {
  skills: skillMapper,
  'highlighted-skills': highlightedSkillMapper,
  certifications: certificationMapper,
  experiences: experienceMapper,
  projects: projectMapper,
  'skill-details': skillDetailMapper,
  initiatives: initiativeMapper,
  capabilities: capabilityMapper,
  evidence: evidenceMapper,
  'capability-projections': capabilityProjectionMapper,
  'roadmap-nodes': roadmapNodeMapper,
  'roadmap-gaps': roadmapGapMapper,
} satisfies {
  [C in CollectionName]: CollectionMapper<CollectionRecord<C>>;
};

export const collectionInsertOrder = [
  'skills',
  'certifications',
  'initiatives',
  'capabilities',
  'evidence',
  'projects',
  'experiences',
  'skill-details',
  'highlighted-skills',
  'capability-projections',
  'roadmap-nodes',
  'roadmap-gaps',
] as const satisfies readonly CollectionName[];
