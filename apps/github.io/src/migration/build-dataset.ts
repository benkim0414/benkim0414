import {
  DATA_SET_VERSION,
  datasetSchema,
  type Dataset,
} from '@benkim0414/schema';

import { kubernetesCertifications } from '../app/certifications/kubernetes-certifications.data';
import { capabilityEvidenceInitiatives } from '../app/devops-capability-evidence/capability-evidence-initiatives';
import {
  curatedDevOpsCapabilityRadarScores,
  devOpsCapabilityEvidenceItems,
  doraCapabilityDefinitions,
} from '../app/devops-capability-evidence/devops-capability-evidence.data';
import { doraCapabilityDescriptions } from '../app/devops-capability-evidence/dora-capability-card.data';
import { devOpsRoadmapItems } from '../app/devops-roadmap/devops-roadmap.data';
import {
  devOpsRoadmapSkillInventoryGaps,
  devOpsRoadmapSkillInventoryNodes,
} from '../app/devops-roadmap/devops-roadmap-skill-inventory.data';
import { experiences } from '../app/experience/experience.data';
import { sampleProjects } from '../app/projects/project-list.data';
import { skillDetailRecords } from '../app/skills/skill-detail.data';
import { highlightedSkillIds, skills } from '../app/skills/skill-list.data';

const inventoryNodesById = new Map(
  devOpsRoadmapSkillInventoryNodes.map((node) => [node.id, node]),
);

const roadmapNodes = devOpsRoadmapItems.map((item) => {
  const inventoryNode = inventoryNodesById.get(item.id);

  return {
    id: item.id,
    title: item.title,
    description: item.description,
    skills: item.skills,
    certifications: item.certifications,
    evidenceSkillTokens: inventoryNode?.evidenceSkillTokens,
    coveredRoadmapConcepts: inventoryNode?.coveredRoadmapConcepts,
  };
});

export function buildDataset(): Dataset {
  const raw = {
    version: DATA_SET_VERSION,
    collections: {
      skills: [...skills],
      'highlighted-skills': highlightedSkillIds.map((skillId) => ({
        skillId,
      })),
      certifications: Object.values(kubernetesCertifications),
      experiences: [...experiences],
      projects: [...sampleProjects],
      'skill-details': [...skillDetailRecords],
      initiatives: Object.values(capabilityEvidenceInitiatives),
      capabilities: doraCapabilityDefinitions.map((definition) => ({
        ...definition,
        description: doraCapabilityDescriptions[definition.key],
      })),
      evidence: [...devOpsCapabilityEvidenceItems],
      'capability-projections': curatedDevOpsCapabilityRadarScores.map(
        ({ capabilityKey, label, evidenceIds, evidenceSummary }) => ({
          capabilityKey,
          label,
          evidenceIds,
          evidenceSummary,
        }),
      ),
      'roadmap-nodes': roadmapNodes,
      'roadmap-gaps': [...devOpsRoadmapSkillInventoryGaps],
    },
  };

  return JSON.parse(JSON.stringify(datasetSchema.parse(raw))) as Dataset;
}

export const moduleDataset = buildDataset();
