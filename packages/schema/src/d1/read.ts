import type { CollectionName } from '../collections.ts';
import {
  DATA_SET_VERSION,
  type Dataset,
  type DatasetCollections,
} from '../dataset.ts';
import {
  collectionInsertOrder,
  collectionMappers,
} from './mappers/registry.ts';
import type {
  CollectionMapper,
  D1Database,
  Row,
} from './mappers/types.ts';

export interface SnapshotRow {
  readonly id: number;
  readonly version: number;
  readonly etag: string;
  readonly data: string;
}

export async function readSnapshot(
  db: D1Database,
): Promise<SnapshotRow | undefined> {
  const result = await db
    .prepare('SELECT id, version, etag, data FROM snapshots WHERE id = 1')
    .all<SnapshotRow>();

  return result.results[0];
}

export async function readDataset(db: D1Database): Promise<Dataset> {
  const rowsByTable: Record<string, Row[]> = {};

  for (const collection of collectionInsertOrder) {
    const mapper = collectionMappers[collection] as CollectionMapper<unknown>;

    for (const table of mapper.tables) {
      if (rowsByTable[table] !== undefined) {
        continue;
      }

      const result = await db
        .prepare(`SELECT * FROM ${table} ORDER BY position ASC, rowid ASC`)
        .all<Row>();
      rowsByTable[table] = result.results;
    }
  }

  const collections = {} as Record<CollectionName, unknown>;

  for (const collection of collectionInsertOrder) {
    const mapper = collectionMappers[collection] as CollectionMapper<unknown>;
    collections[collection] = mapper.fromRows(rowsByTable);
  }

  return {
    version: DATA_SET_VERSION,
    collections: collections as unknown as DatasetCollections,
  };
}
