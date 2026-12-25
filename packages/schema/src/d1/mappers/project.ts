import type { Project } from '../../records/project.ts';
import {
  booleanValue,
  byPosition,
  flag,
  optionalText,
  rowsFor,
  text,
  type CollectionMapper,
  type Row,
  type RowSet,
} from './types.ts';

const tables = [
  'projects',
  'project_skills',
  'project_evidence',
  'project_capabilities',
] as const;

const relatedRows = (rows: readonly Row[], projectId: string): Row[] =>
  byPosition(rows).filter((row) => row.project_id === projectId);

export const projectMapper: CollectionMapper<Project> = {
  collection: 'projects',
  table: 'projects',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    project_skills: 'project_id',
    project_evidence: 'project_id',
    project_capabilities: 'project_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      projects: [
        {
          id: record.id,
          position,
          title: record.title,
          description: record.description,
          github_url: record.githubUrl,
          has_evidence_ids: booleanValue(
            record.evidenceIds !== undefined,
          ),
          has_capability_keys: booleanValue(
            record.capabilityKeys !== undefined,
          ),
        },
      ],
      project_skills: record.skills.map((skill, index) => ({
        project_id: record.id,
        position: index,
        label: skill.label,
        brand_label: skill.brandLabel ?? null,
      })),
      project_evidence: (record.evidenceIds ?? []).map(
        (evidenceId, index) => ({
          project_id: record.id,
          position: index,
          evidence_id: evidenceId,
        }),
      ),
      project_capabilities: (record.capabilityKeys ?? []).map(
        (capabilityKey, index) => ({
          project_id: record.id,
          position: index,
          capability_key: capabilityKey,
        }),
      ),
    };

    return rowSet;
  },
  fromRows(rows) {
    const skillRows = rowsFor(rows, 'project_skills');
    const evidenceRows = rowsFor(rows, 'project_evidence');
    const capabilityRows = rowsFor(rows, 'project_capabilities');

    return byPosition(rowsFor(rows, 'projects')).map((row) => {
      const id = text(row, 'id');
      const project: Project = {
        id,
        title: text(row, 'title'),
        description: text(row, 'description'),
        skills: relatedRows(skillRows, id).map((skillRow) => {
          const brandLabel = optionalText(skillRow, 'brand_label');
          return {
            label: text(skillRow, 'label'),
            ...(brandLabel === undefined ? {} : { brandLabel }),
          };
        }),
        githubUrl: text(row, 'github_url'),
        ...(flag(row, 'has_evidence_ids')
          ? {
              evidenceIds: relatedRows(evidenceRows, id).map(
                (evidenceRow) => text(evidenceRow, 'evidence_id'),
              ),
            }
          : {}),
        ...(flag(row, 'has_capability_keys')
          ? {
              capabilityKeys: relatedRows(capabilityRows, id).map(
                (capabilityRow) => text(capabilityRow, 'capability_key'),
              ),
            }
          : {}),
      };

      return project;
    });
  },
};
