import type { CapabilityProjection } from '../../records/capability-projection.ts';
import {
  byPosition,
  optionalText,
  rowsFor,
  text,
  type CollectionMapper,
  type Row,
  type RowSet,
} from './types.ts';

const tables = [
  'capability_projections',
  'capability_projection_evidence',
] as const;

const relatedRows = (
  rows: readonly Row[],
  capabilityKey: string,
): Row[] =>
  byPosition(rows).filter(
    (row) => row.capability_key === capabilityKey,
  );

export const capabilityProjectionMapper: CollectionMapper<CapabilityProjection> =
  {
    collection: 'capability-projections',
    table: 'capability_projections',
    primaryKey: 'capability_key',
    tables,
    ownerColumns: {
      capability_projection_evidence: 'capability_key',
    },
    toRows(record, position) {
      const rowSet: RowSet = {
        capability_projections: [
          {
            capability_key: record.capabilityKey,
            position,
            label: record.label,
            evidence_summary: record.evidenceSummary ?? null,
          },
        ],
        capability_projection_evidence: record.evidenceIds.map(
          (evidenceId, index) => ({
            capability_key: record.capabilityKey,
            position: index,
            evidence_id: evidenceId,
          }),
        ),
      };

      return rowSet;
    },
    fromRows(rows) {
      const evidenceRows = rowsFor(
        rows,
        'capability_projection_evidence',
      );

      return byPosition(rowsFor(rows, 'capability_projections')).map(
        (row) => {
          const capabilityKey = text(
            row,
            'capability_key',
          ) as CapabilityProjection['capabilityKey'];
          const evidenceSummary = optionalText(row, 'evidence_summary');

          return {
            capabilityKey,
            label: text(row, 'label'),
            evidenceIds: relatedRows(evidenceRows, capabilityKey).map(
              (evidenceRow) => text(evidenceRow, 'evidence_id'),
            ),
            ...(evidenceSummary === undefined ? {} : { evidenceSummary }),
          };
        },
      );
    },
  };
