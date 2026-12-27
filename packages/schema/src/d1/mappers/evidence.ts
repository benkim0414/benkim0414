import type {
  CapabilityEvidenceMetric,
  Evidence,
} from '../../records/evidence.ts';
import type { Initiative } from '../../records/initiative.ts';
import {
  booleanValue,
  byPosition,
  flag,
  integer,
  optionalNumber,
  optionalText,
  rowsFor,
  text,
  type CollectionMapper,
  type Row,
  type RowSet,
} from './types.ts';

const tables = [
  'evidence',
  'evidence_capabilities',
  'evidence_technologies',
  'evidence_metrics',
  'evidence_facts',
  'evidence_supporting_evidence',
] as const;

const relatedRows = (rows: readonly Row[], evidenceId: string): Row[] =>
  byPosition(rows).filter((row) => row.evidence_id === evidenceId);

const metricFromRow = (row: Row): CapabilityEvidenceMetric => {
  const denominator = optionalNumber(row, 'denominator');

  return {
    label: text(row, 'label'),
    value: integer(row, 'value'),
    unit: text(row, 'unit') as CapabilityEvidenceMetric['unit'],
    measuredAt: text(row, 'measured_at'),
    ...(denominator === undefined ? {} : { denominator }),
  };
};

export const evidenceMapper: CollectionMapper<Evidence> = {
  collection: 'evidence',
  table: 'evidence',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    evidence_capabilities: 'evidence_id',
    evidence_technologies: 'evidence_id',
    evidence_metrics: 'evidence_id',
    evidence_facts: 'evidence_id',
    evidence_supporting_evidence: 'evidence_id',
  },
  toRows(record, position) {
    const details = record.details;
    const certificationMetadata = record.certificationMetadata;
    const rowSet: RowSet = {
      evidence: [
        {
          id: record.id,
          position,
          title: record.title,
          label: record.label ?? null,
          type: record.type,
          date: record.date ?? null,
          end_date: record.endDate ?? null,
          citation_icon: record.citationIcon ?? null,
          issuer: record.issuer ?? null,
          organization: record.organization ?? null,
          summary: record.summary,
          has_certification_metadata: booleanValue(
            certificationMetadata !== undefined,
          ),
          certification_metadata_id: certificationMetadata?.id ?? null,
          certification_metadata_name: certificationMetadata?.name ?? null,
          certification_metadata_completed_at:
            certificationMetadata?.completedAt ?? null,
          has_details: booleanValue(details !== undefined),
          details_initiative_id: details?.initiative.id ?? null,
          details_initiative_label: details?.initiative.label ?? null,
          details_period_started_at: details?.period.startedAt ?? null,
          details_period_ended_at: details?.period.endedAt ?? null,
          has_technologies: booleanValue(
            record.technologies !== undefined,
          ),
          learning_kind: record.learningKind ?? null,
          has_supporting_evidence_ids: booleanValue(
            record.supportingEvidenceIds !== undefined,
          ),
          is_public: booleanValue(record.isPublic),
          is_sensitive:
            record.isSensitive === undefined
              ? null
              : booleanValue(record.isSensitive),
          strength: record.strength,
        },
      ],
      evidence_capabilities: record.capabilityKeys.map(
        (capabilityKey, index) => ({
          evidence_id: record.id,
          position: index,
          capability_key: capabilityKey,
        }),
      ),
      evidence_technologies: (record.technologies ?? []).map(
        (technology, index) => ({
          evidence_id: record.id,
          position: index,
          technology,
        }),
      ),
      evidence_metrics: (details?.metrics ?? []).map((metric, index) => ({
        evidence_id: record.id,
        position: index,
        label: metric.label,
        value: metric.value,
        unit: metric.unit,
        measured_at: metric.measuredAt,
        denominator: metric.denominator ?? null,
      })),
      evidence_facts: (details?.facts ?? []).map((fact, index) => ({
        evidence_id: record.id,
        position: index,
        fact,
      })),
      evidence_supporting_evidence: (
        record.supportingEvidenceIds ?? []
      ).map((supportingEvidenceId, index) => ({
        evidence_id: record.id,
        position: index,
        supporting_evidence_id: supportingEvidenceId,
      })),
    };

    return rowSet;
  },
  fromRows(rows) {
    const capabilityRows = rowsFor(rows, 'evidence_capabilities');
    const technologyRows = rowsFor(rows, 'evidence_technologies');
    const metricRows = rowsFor(rows, 'evidence_metrics');
    const factRows = rowsFor(rows, 'evidence_facts');
    const supportingRows = rowsFor(
      rows,
      'evidence_supporting_evidence',
    );

    return byPosition(rowsFor(rows, 'evidence')).map((row) => {
      const id = text(row, 'id');
      const label = optionalText(row, 'label');
      const date = optionalText(row, 'date');
      const endDate = optionalText(row, 'end_date');
      const citationIcon = optionalText(row, 'citation_icon');
      const issuer = optionalText(row, 'issuer');
      const organization = optionalText(row, 'organization');
      const learningKind = optionalText(row, 'learning_kind');
      const isSensitive = row.is_sensitive;
      const evidence: Evidence = {
        id,
        title: text(row, 'title'),
        ...(label === undefined ? {} : { label }),
        type: text(row, 'type') as Evidence['type'],
        capabilityKeys: relatedRows(capabilityRows, id).map(
          (capabilityRow) =>
            text(
              capabilityRow,
              'capability_key',
            ) as Evidence['capabilityKeys'][number],
        ),
        ...(date === undefined ? {} : { date }),
        ...(endDate === undefined ? {} : { endDate }),
        ...(citationIcon === undefined ? {} : { citationIcon }),
        ...(flag(row, 'has_certification_metadata')
          ? {
              certificationMetadata: {
                id: text(row, 'certification_metadata_id'),
                name: text(row, 'certification_metadata_name'),
                completedAt: text(
                  row,
                  'certification_metadata_completed_at',
                ),
              },
            }
          : {}),
        ...(issuer === undefined ? {} : { issuer }),
        ...(organization === undefined ? {} : { organization }),
        summary: text(row, 'summary'),
        ...(flag(row, 'has_details')
          ? {
              details: {
                initiative: {
                  id: text(
                    row,
                    'details_initiative_id',
                  ) as Initiative['id'],
                  label: text(row, 'details_initiative_label'),
                },
                period: {
                  startedAt: text(row, 'details_period_started_at'),
                  ...(optionalText(row, 'details_period_ended_at') ===
                  undefined
                    ? {}
                    : {
                        endedAt: optionalText(
                          row,
                          'details_period_ended_at',
                        ),
                      }),
                },
                metrics: relatedRows(metricRows, id).map(metricFromRow),
                facts: relatedRows(factRows, id).map((factRow) =>
                  text(factRow, 'fact'),
                ),
              },
            }
          : {}),
        ...(flag(row, 'has_technologies')
          ? {
              technologies: relatedRows(technologyRows, id).map(
                (technologyRow) => text(technologyRow, 'technology'),
              ),
            }
          : {}),
        ...(learningKind === undefined
          ? {}
          : {
              learningKind:
                learningKind as Evidence['learningKind'],
            }),
        isPublic: flag(row, 'is_public'),
        ...(isSensitive === null || isSensitive === undefined
          ? {}
          : { isSensitive: Number(isSensitive) === 1 }),
        strength: text(row, 'strength') as Evidence['strength'],
        ...(flag(row, 'has_supporting_evidence_ids')
          ? {
              supportingEvidenceIds: relatedRows(supportingRows, id).map(
                (supportingRow) =>
                  text(supportingRow, 'supporting_evidence_id'),
              ),
            }
          : {}),
      };

      return evidence;
    });
  },
};
