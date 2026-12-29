import type { RoadmapNode } from '@benkim0414/schema';

import type { CertificationCitationProps } from '../certifications/certification-citation';

export type Certification = Omit<
  CertificationCitationProps,
  'number' | 'currentDate'
>;

/** The timeline and the stepper also accept certifications without a record. */
export interface DevOpsRoadmapItem extends Omit<RoadmapNode, 'certifications'> {
  certifications?: readonly Certification[];
}

export interface DevOpsRoadmapProps {
  ariaLabel?: string;
  items?: readonly DevOpsRoadmapItem[];
  isReversed?: boolean;
}
