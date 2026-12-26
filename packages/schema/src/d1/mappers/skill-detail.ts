import type { SkillDetailRecord } from '../../records/skill-detail.ts';
import {
  byPosition,
  rowsFor,
  text,
  type CollectionMapper,
  type Row,
  type RowSet,
} from './types.ts';

const tables = [
  'skill_details',
  'skill_detail_experiences',
  'skill_detail_experience_evidence',
  'skill_detail_projects',
] as const;

const relatedRows = (rows: readonly Row[], skillId: string): Row[] =>
  byPosition(rows).filter((row) => row.skill_id === skillId);

export const skillDetailMapper: CollectionMapper<SkillDetailRecord> = {
  collection: 'skill-details',
  table: 'skill_details',
  primaryKey: 'skill_id',
  tables,
  ownerColumns: {
    skill_detail_experiences: 'skill_id',
    skill_detail_experience_evidence: 'skill_id',
    skill_detail_projects: 'skill_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      skill_details: [
        {
          skill_id: record.skillId,
          position,
        },
      ],
      skill_detail_experiences: record.experienceIds.map(
        (experienceId, index) => ({
          skill_id: record.skillId,
          position: index,
          experience_id: experienceId,
        }),
      ),
      skill_detail_experience_evidence: record.experienceEvidenceIds.map(
        (evidenceId, index) => ({
          skill_id: record.skillId,
          position: index,
          evidence_id: evidenceId,
        }),
      ),
      skill_detail_projects: record.projectIds.map(
        (projectId, index) => ({
          skill_id: record.skillId,
          position: index,
          project_id: projectId,
        }),
      ),
    };

    return rowSet;
  },
  fromRows(rows) {
    const experienceRows = rowsFor(rows, 'skill_detail_experiences');
    const evidenceRows = rowsFor(
      rows,
      'skill_detail_experience_evidence',
    );
    const projectRows = rowsFor(rows, 'skill_detail_projects');

    return byPosition(rowsFor(rows, 'skill_details')).map((row) => {
      const skillId = text(row, 'skill_id');

      return {
        skillId,
        experienceIds: relatedRows(experienceRows, skillId).map(
          (experienceRow) => text(experienceRow, 'experience_id'),
        ),
        experienceEvidenceIds: relatedRows(evidenceRows, skillId).map(
          (evidenceRow) => text(evidenceRow, 'evidence_id'),
        ),
        projectIds: relatedRows(projectRows, skillId).map((projectRow) =>
          text(projectRow, 'project_id'),
        ),
      };
    });
  },
};
