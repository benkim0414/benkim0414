import type { Capability } from '../../records/capability.ts';
import {
  byPosition,
  rowsFor,
  text,
  type CollectionMapper,
} from './types.ts';

const tables = ['capabilities'] as const;

export const capabilityMapper: CollectionMapper<Capability> = {
  collection: 'capabilities',
  table: 'capabilities',
  primaryKey: 'key',
  tables,
  ownerColumns: {},
  toRows(record, position) {
    return {
      capabilities: [
        {
          key: record.key,
          position,
          label: record.label,
          short_label: record.shortLabel,
          description: record.description,
        },
      ],
    };
  },
  fromRows(rows) {
    return byPosition(rowsFor(rows, 'capabilities')).map((row) => ({
      key: text(row, 'key') as Capability['key'],
      label: text(row, 'label'),
      shortLabel: text(row, 'short_label'),
      description: text(row, 'description'),
    }));
  },
};
