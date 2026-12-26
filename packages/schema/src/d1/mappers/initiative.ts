import type { Initiative } from '../../records/initiative.ts';
import {
  byPosition,
  rowsFor,
  text,
  type CollectionMapper,
} from './types.ts';

const tables = ['initiatives'] as const;

export const initiativeMapper: CollectionMapper<Initiative> = {
  collection: 'initiatives',
  table: 'initiatives',
  primaryKey: 'id',
  tables,
  ownerColumns: {},
  toRows(record, position) {
    return {
      initiatives: [
        {
          id: record.id,
          position,
          label: record.label,
        },
      ],
    };
  },
  fromRows(rows) {
    return byPosition(rowsFor(rows, 'initiatives')).map((row) => ({
      id: text(row, 'id') as Initiative['id'],
      label: text(row, 'label'),
    }));
  },
};
