import type {
  Experience,
  ExperienceKind,
} from '../../records/experience.ts';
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
  'experiences',
  'experience_narratives',
  'experience_environments',
  'experience_skills',
  'experience_projects',
  'experience_capabilities',
  'experience_technologies',
  'experience_supporting_evidence',
] as const;

const relatedRows = (
  rows: readonly Row[],
  experienceId: string,
): Row[] =>
  byPosition(rows).filter((row) => row.experience_id === experienceId);

export const experienceMapper: CollectionMapper<Experience> = {
  collection: 'experiences',
  table: 'experiences',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    experience_narratives: 'experience_id',
    experience_environments: 'experience_id',
    experience_skills: 'experience_id',
    experience_projects: 'experience_id',
    experience_capabilities: 'experience_id',
    experience_technologies: 'experience_id',
    experience_supporting_evidence: 'experience_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      experiences: [
        {
          id: record.id,
          position,
          kind: record.kind,
          title: record.title,
          summary: record.summary,
          role: record.role ?? null,
          period_started_at: record.period?.startedAt ?? null,
          period_ended_at: record.period?.endedAt ?? null,
          has_environments: booleanValue(
            record.environments !== undefined,
          ),
          has_supporting_evidence_ids: booleanValue(
            record.supportingEvidenceIds !== undefined,
          ),
          proof_url: record.proofUrl ?? null,
          is_public: booleanValue(record.isPublic),
          is_sensitive:
            record.isSensitive === undefined
              ? null
              : booleanValue(record.isSensitive),
        },
      ],
      experience_narratives: record.narrative.map((narrative, index) => ({
        experience_id: record.id,
        position: index,
        text: narrative,
      })),
      experience_environments: (record.environments ?? []).map(
        (environment, index) => ({
          experience_id: record.id,
          position: index,
          label: environment.label,
        }),
      ),
      experience_skills: record.skillIds.map((skillId, index) => ({
        experience_id: record.id,
        position: index,
        skill_id: skillId,
      })),
      experience_projects: record.projectIds.map((projectId, index) => ({
        experience_id: record.id,
        position: index,
        project_id: projectId,
      })),
      experience_capabilities: record.capabilityKeys.map(
        (capabilityKey, index) => ({
          experience_id: record.id,
          position: index,
          capability_key: capabilityKey,
        }),
      ),
      experience_technologies: record.technologies.map(
        (technology, index) => ({
          experience_id: record.id,
          position: index,
          technology,
        }),
      ),
      experience_supporting_evidence: (
        record.supportingEvidenceIds ?? []
      ).map((evidenceId, index) => ({
        experience_id: record.id,
        position: index,
        evidence_id: evidenceId,
      })),
    };

    return rowSet;
  },
  fromRows(rows) {
    const narrativeRows = rowsFor(rows, 'experience_narratives');
    const environmentRows = rowsFor(rows, 'experience_environments');
    const skillRows = rowsFor(rows, 'experience_skills');
    const projectRows = rowsFor(rows, 'experience_projects');
    const capabilityRows = rowsFor(rows, 'experience_capabilities');
    const technologyRows = rowsFor(rows, 'experience_technologies');
    const supportingRows = rowsFor(
      rows,
      'experience_supporting_evidence',
    );

    return byPosition(rowsFor(rows, 'experiences')).map((row) => {
      const id = text(row, 'id');
      const role = optionalText(row, 'role');
      const proofUrl = optionalText(row, 'proof_url');
      const periodStartedAt = optionalText(row, 'period_started_at');
      const periodEndedAt = optionalText(row, 'period_ended_at');
      const isSensitive = row.is_sensitive;
      const experience: Experience = {
        id,
        kind: text(row, 'kind') as ExperienceKind,
        title: text(row, 'title'),
        summary: text(row, 'summary'),
        narrative: relatedRows(narrativeRows, id).map((narrativeRow) =>
          text(narrativeRow, 'text'),
        ),
        ...(role === undefined ? {} : { role }),
        ...(periodStartedAt === undefined
          ? {}
          : {
              period: {
                startedAt: periodStartedAt,
                ...(periodEndedAt === undefined
                  ? {}
                  : { endedAt: periodEndedAt }),
              },
            }),
        ...(flag(row, 'has_environments')
          ? {
              environments: relatedRows(environmentRows, id).map(
                (environmentRow) => ({
                  label: text(environmentRow, 'label'),
                }),
              ),
            }
          : {}),
        skillIds: relatedRows(skillRows, id).map((skillRow) =>
          text(skillRow, 'skill_id'),
        ),
        projectIds: relatedRows(projectRows, id).map((projectRow) =>
          text(projectRow, 'project_id'),
        ),
        capabilityKeys: relatedRows(capabilityRows, id).map(
          (capabilityRow) =>
            text(
              capabilityRow,
              'capability_key',
            ) as Experience['capabilityKeys'][number],
        ),
        technologies: relatedRows(technologyRows, id).map(
          (technologyRow) => text(technologyRow, 'technology'),
        ),
        ...(flag(row, 'has_supporting_evidence_ids')
          ? {
              supportingEvidenceIds: relatedRows(supportingRows, id).map(
                (supportingRow) => text(supportingRow, 'evidence_id'),
              ),
            }
          : {}),
        ...(proofUrl === undefined ? {} : { proofUrl }),
        isPublic: flag(row, 'is_public'),
        ...(isSensitive === null || isSensitive === undefined
          ? {}
          : { isSensitive: Number(isSensitive) === 1 }),
      };

      return experience;
    });
  },
};
