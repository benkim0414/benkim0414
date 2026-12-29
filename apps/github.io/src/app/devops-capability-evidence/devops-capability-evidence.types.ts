import type { DoraCapabilityKey, EvidenceType } from '@benkim0414/schema';

export type {
  CapabilityEvidenceDetails,
  CapabilityEvidenceInitiativeId,
  CapabilityEvidenceMetric,
  CapabilityEvidencePeriod,
  CapabilityProjection as DoraCapabilityScoreProjection,
  DoraCapabilityKey,
  Evidence as CapabilityEvidenceItem,
  EvidenceStrength,
  EvidenceType,
  Initiative as CapabilityEvidenceInitiative,
  LearningEvidenceKind,
} from '@benkim0414/schema';

export interface DoraCapabilityDefinition {
  key: DoraCapabilityKey;
  label: string;
  shortLabel: string;
}

export interface DoraCapabilityScore {
  capabilityKey: DoraCapabilityKey;
  label: string;
  score: number;
  maxScore: 5;
  evidenceIds: readonly string[];
  strongestEvidenceId?: string;
  evidenceCounts: Partial<Record<EvidenceType, number>>;
  evidenceSummary?: string;
}
