import { z } from 'zod';

import {
  collectionNames,
  getCollectionDefinition,
  type CollectionName,
} from '@benkim0414/schema';
import type { D1Database } from '@benkim0414/schema/d1';

import { loadCurrentDataset } from '../write.ts';

export const collectionNameSchema = z.enum(
  collectionNames as [CollectionName, ...CollectionName[]],
);

export const jsonResult = (payload: unknown) => ({
  content: [
    {
      type: 'text' as const,
      text: JSON.stringify(payload, null, 2),
    },
  ],
});

export const errorResult = (payload: unknown) => ({
  isError: true,
  content: [
    {
      type: 'text' as const,
      text: JSON.stringify(payload, null, 2),
    },
  ],
});

export const recordsIn = async (
  db: D1Database,
  collection: CollectionName,
): Promise<readonly Record<string, unknown>[]> => {
  const dataset = await loadCurrentDataset(db);

  return dataset.collections[collection] as readonly Record<string, unknown>[];
};

export const findRecord = (
  records: readonly Record<string, unknown>[],
  collection: CollectionName,
  id: string,
): Record<string, unknown> | undefined => {
  const idField = getCollectionDefinition(collection).idField;

  return records.find((record) => record[idField] === id);
};

export const missingRecordResult = (collection: CollectionName, id: string) => {
  const idField = getCollectionDefinition(collection).idField;

  return errorResult({
    ok: false,
    violations: [
      {
        rule: 'record.missing',
        collection,
        recordId: id,
        field: idField,
        message: `${collection} record "${id}" does not exist.`,
      },
    ],
  });
};
