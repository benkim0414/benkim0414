import type { Certification } from '../../records/certification.ts';
import {
  booleanValue,
  byPosition,
  flag,
  optionalText,
  rowsFor,
  text,
  type CollectionMapper,
  type RowSet,
} from './types.ts';

const tables = ['certifications', 'certification_skills'] as const;

export const certificationMapper: CollectionMapper<Certification> = {
  collection: 'certifications',
  table: 'certifications',
  primaryKey: 'id',
  tables,
  ownerColumns: {
    certification_skills: 'certification_id',
  },
  toRows(record, position) {
    const rowSet: RowSet = {
      certifications: [
        {
          id: record.id,
          position,
          title: record.title,
          url: record.url,
          expires_at: record.expiresAt,
          citation_icon: record.citationIcon ?? null,
          has_metadata: booleanValue(record.metadata !== undefined),
          metadata_id: record.metadata?.id ?? null,
          metadata_name: record.metadata?.name ?? null,
          metadata_completed_at: record.metadata?.completedAt ?? null,
        },
      ],
      certification_skills: record.skills.map((skill, index) => ({
        certification_id: record.id,
        position: index,
        skill,
      })),
    };

    return rowSet;
  },
  fromRows(rows) {
    const skillRows = rowsFor(rows, 'certification_skills');

    return byPosition(rowsFor(rows, 'certifications')).map((row) => {
      const id = text(row, 'id');
      const skills = byPosition(skillRows)
        .filter((skillRow) => skillRow.certification_id === id)
        .map((skillRow) => text(skillRow, 'skill'));
      const citationIcon = optionalText(row, 'citation_icon');
      const certification: Certification = {
        id,
        title: text(row, 'title'),
        url: text(row, 'url'),
        skills,
        expiresAt: text(row, 'expires_at'),
        ...(citationIcon === undefined ? {} : { citationIcon }),
      };

      if (flag(row, 'has_metadata')) {
        return {
          ...certification,
          metadata: {
            id: text(row, 'metadata_id'),
            name: text(row, 'metadata_name'),
            completedAt: text(row, 'metadata_completed_at'),
          },
        };
      }

      return certification;
    });
  },
};
