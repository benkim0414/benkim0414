import type { Capability, Dataset } from '@benkim0414/schema';

import { cncfCertificationBadges } from '../certifications/cncf-certification-badges';
import type { CertificationRecord } from '../certifications/certification.types';
import { getCapabilityEvidenceScores } from '../devops-capability-evidence/devops-capability-evidence.scoring';
import type {
  CapabilityEvidenceItem,
  DoraCapabilityScore,
} from '../devops-capability-evidence/devops-capability-evidence.types';
import type { DevOpsRoadmapItem } from '../devops-roadmap/devops-roadmap.types';
import type { Project } from '../projects/project-list.types';
import type { SkillDetailSources } from '../skills/skill-detail.types';
import type { Skill } from '../skills/skill-list.types';

/** The data set in the shapes that the components use. */
export interface PortfolioData {
  readonly skills: readonly Skill[];
  readonly highlightedSkills: readonly Skill[];
  readonly certifications: readonly CertificationRecord[];
  readonly projects: readonly Project[];
  readonly skillDetailSources: SkillDetailSources;
  readonly capabilities: readonly Capability[];
  readonly evidenceItems: readonly CapabilityEvidenceItem[];
  readonly capabilityScores: readonly DoraCapabilityScore[];
  readonly roadmapItems: readonly DevOpsRoadmapItem[];
}

const badgeBySlug: ReadonlyMap<string, string> = new Map(
  Object.entries(cncfCertificationBadges).map(([title, badge]) => [
    title.toLowerCase(),
    badge,
  ]),
);

/**
 * Records store a badge slug. The imported records store the source path of the
 * image, so its file name is the slug.
 */
function resolveBadge(citationIcon: string | undefined): string | undefined {
  const fileName = citationIcon?.split('/').pop();

  return fileName && badgeBySlug.get(fileName.replace(/\.\w+$/, ''));
}

function withBadge<T extends { readonly citationIcon?: string }>(record: T): T {
  return record.citationIcon === undefined
    ? record
    : { ...record, citationIcon: resolveBadge(record.citationIcon) };
}

function withCertificationBadges<
  Certification extends { readonly citationIcon?: string },
  T extends { readonly certifications?: readonly Certification[] },
>(record: T): T {
  return record.certifications
    ? { ...record, certifications: record.certifications.map(withBadge) }
    : record;
}

export function derivePortfolioData({ collections }: Dataset): PortfolioData {
  const skills = collections.skills.map(
    // The schema accepts only the integers from 1 to 5.
    (skill) => withCertificationBadges(skill) as Skill,
  );
  const evidenceItems = collections.evidence.map(withBadge);
  const { projects } = collections;

  return {
    skills,
    highlightedSkills: collections['highlighted-skills'].map(({ skillId }) => {
      const skill = skills.find(({ id }) => id === skillId);

      if (!skill) {
        throw new Error(`Highlighted skill "${skillId}" does not exist.`);
      }

      return skill;
    }),
    certifications: collections.certifications.map(withBadge),
    projects,
    skillDetailSources: {
      skills,
      detailRecords: collections['skill-details'],
      evidenceItems,
      projects,
      experiences: collections.experiences,
    },
    capabilities: collections.capabilities,
    evidenceItems,
    capabilityScores: getCapabilityEvidenceScores(
      collections['capability-projections'],
      evidenceItems,
    ),
    roadmapItems: collections['roadmap-nodes'].map(withCertificationBadges),
  };
}
