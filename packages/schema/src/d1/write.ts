import type { CollectionName } from '../collections.ts';
import type { Dataset } from '../dataset.ts';
import {
  collectionInsertOrder,
  collectionMappers,
} from './mappers/registry.ts';
import type {
  CollectionMapper,
  CollectionRecord,
  Row,
  SqlStatement,
  SqlValue,
} from './mappers/types.ts';

export type { SqlStatement } from './mappers/types.ts';

export interface AuditEntry {
  readonly time: string;
  readonly githubLogin: string;
  readonly tool: string;
  readonly collection: CollectionName;
  readonly recordId: string;
  readonly recordBefore: unknown;
  readonly recordAfter: unknown;
}

const maxBoundParameters = 100;
const snapshotChunkLength = 16_000;

const isHighSurrogate = (codeUnit: number): boolean =>
  codeUnit >= 0xd800 && codeUnit <= 0xdbff;

// A UTF-16 code unit is 3 UTF-8 bytes at most, so a chunk is 48,000 bytes at
// most. That is below the D1 limit of 100,000 bytes for one statement.
const chunkSnapshotJson = (value: string): string[] => {
  const chunks: string[] = [];
  let start = 0;

  while (start < value.length) {
    let end = Math.min(start + snapshotChunkLength, value.length);

    if (end < value.length && isHighSurrogate(value.charCodeAt(end - 1))) {
      end -= 1;
    }

    chunks.push(value.slice(start, end));
    start = end;
  }

  return chunks;
};

const valueOrNil = (value: SqlValue | undefined): SqlValue =>
  value === undefined ? null : value;

export function buildInsertStatements(
  table: string,
  rows: readonly Row[],
  maxParameters: number = maxBoundParameters,
): SqlStatement[] {
  if (rows.length === 0) {
    return [];
  }

  const columns = Object.keys(rows[0]);

  if (columns.length === 0) {
    throw new Error(`Cannot insert a row with no columns into ${table}.`);
  }

  if (columns.length > maxParameters) {
    throw new Error(
      `A row for ${table} needs ${columns.length} parameters, above ${maxParameters}.`,
    );
  }

  const rowsPerStatement = Math.max(
    1,
    Math.floor(maxParameters / columns.length),
  );
  const statements: SqlStatement[] = [];

  for (let start = 0; start < rows.length; start += rowsPerStatement) {
    const chunk = rows.slice(start, start + rowsPerStatement);
    const placeholders = chunk
      .map(() => `(${columns.map(() => '?').join(', ')})`)
      .join(', ');
    const params = chunk.flatMap((row) =>
      columns.map((column) => valueOrNil(row[column])),
    );

    statements.push({
      sql: `INSERT INTO ${table} (${columns.join(', ')}) VALUES ${placeholders}`,
      params,
    });
  }

  return statements;
}

const ownerColumnFor = (
  mapper: CollectionMapper<unknown>,
  table: string,
): string => {
  const ownerColumn = mapper.ownerColumns[table];

  if (!ownerColumn) {
    throw new Error(
      `No owner column is registered for ${table} in ${mapper.collection}.`,
    );
  }

  return ownerColumn;
};

// Table positions must equal the record's index in the snapshot. An insert, a
// move, or a delete changes the index of the other records also.
const renumberAroundStatement = (
  mapper: CollectionMapper<unknown>,
  id: SqlValue,
  position: number,
): SqlStatement => ({
  sql: `UPDATE ${mapper.table} SET position = ranked.n + (ranked.n >= ?) FROM (SELECT ${mapper.primaryKey} AS id, ROW_NUMBER() OVER (ORDER BY position, rowid) - 1 AS n FROM ${mapper.table} WHERE ${mapper.primaryKey} <> ?) AS ranked WHERE ${mapper.table}.${mapper.primaryKey} = ranked.id AND ${mapper.table}.position <> ranked.n + (ranked.n >= ?)`,
  params: [position, id, position],
});

const renumberStatement = (
  mapper: CollectionMapper<unknown>,
): SqlStatement => ({
  sql: `UPDATE ${mapper.table} SET position = ranked.n FROM (SELECT ${mapper.primaryKey} AS id, ROW_NUMBER() OVER (ORDER BY position, rowid) - 1 AS n FROM ${mapper.table}) AS ranked WHERE ${mapper.table}.${mapper.primaryKey} = ranked.id AND ${mapper.table}.position <> ranked.n`,
  params: [],
});

export function buildUpsertStatements<C extends CollectionName>(
  collection: C,
  record: CollectionRecord<C>,
  position: number,
): SqlStatement[] {
  const mapper = collectionMappers[collection] as CollectionMapper<
    CollectionRecord<C>
  >;
  const rowSet = mapper.toRows(record, position);
  const entityRow = rowSet[mapper.table]?.[0];

  if (!entityRow) {
    throw new Error(`The ${collection} mapper produced no entity row.`);
  }

  const columns = Object.keys(entityRow);
  const updates = columns
    .filter((column) => column !== mapper.primaryKey)
    .map((column) => `${column} = excluded.${column}`);
  const statements: SqlStatement[] = [
    {
      sql: `INSERT INTO ${mapper.table} (${columns.join(', ')}) VALUES (${columns
        .map(() => '?')
        .join(
          ', ',
        )}) ON CONFLICT(${mapper.primaryKey}) DO UPDATE SET ${updates.join(
        ', ',
      )}`,
      params: columns.map((column) => valueOrNil(entityRow[column])),
    },
    renumberAroundStatement(
      mapper as CollectionMapper<unknown>,
      valueOrNil(entityRow[mapper.primaryKey]),
      position,
    ),
  ];

  for (const table of mapper.tables.slice(1)) {
    const ownerColumn = ownerColumnFor(
      mapper as CollectionMapper<unknown>,
      table,
    );
    const rows = rowSet[table] ?? [];

    statements.push({
      sql: `DELETE FROM ${table} WHERE ${ownerColumn} = ?`,
      params: [valueOrNil(entityRow[mapper.primaryKey])],
    });
    statements.push(...buildInsertStatements(table, rows));
  }

  return statements;
}

export function buildDeleteStatements(
  collection: CollectionName,
  id: string,
): SqlStatement[] {
  const mapper = collectionMappers[collection] as CollectionMapper<unknown>;
  const statements: SqlStatement[] = [];
  const childTables = mapper.tables.slice(1);

  for (const table of [...childTables].reverse()) {
    statements.push({
      sql: `DELETE FROM ${table} WHERE ${ownerColumnFor(mapper, table)} = ?`,
      params: [id],
    });
  }

  statements.push({
    sql: `DELETE FROM ${mapper.table} WHERE ${mapper.primaryKey} = ?`,
    params: [id],
  });
  statements.push(renumberStatement(mapper));

  return statements;
}

export function buildReorderStatements(
  collection: CollectionName,
  ids: readonly string[],
): SqlStatement[] {
  const mapper = collectionMappers[collection] as CollectionMapper<unknown>;

  return ids.map((id, position) => ({
    sql: `UPDATE ${mapper.table} SET position = ? WHERE ${mapper.primaryKey} = ?`,
    params: [position, id],
  }));
}

export function buildSnapshotStatements(
  dataset: Dataset,
  etag: string,
): SqlStatement[] {
  const json = JSON.stringify(dataset);

  if (json === undefined) {
    throw new Error('The data set must serialize to JSON.');
  }

  const [firstChunk, ...remainingChunks] = chunkSnapshotJson(json);

  return [
    {
      sql: `INSERT INTO snapshots (id, version, etag, data) VALUES (1, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET version = excluded.version, etag = excluded.etag, data = excluded.data`,
      params: [dataset.version, etag, firstChunk],
    },
    ...remainingChunks.map((chunk) => ({
      sql: `UPDATE snapshots SET data = data || ? WHERE id = 1`,
      params: [chunk],
    })),
  ];
}

export function buildSnapshotStatement(
  dataset: Dataset,
  etag: string,
): SqlStatement {
  const statements = buildSnapshotStatements(dataset, etag);

  if (statements.length > 1) {
    throw new Error(
      `The snapshot needs ${statements.length} D1 statements. Use buildSnapshotStatements so callers write every chunk.`,
    );
  }

  return statements[0];
}

const jsonOrNull = (value: unknown): string | null =>
  value === null || value === undefined ? null : JSON.stringify(value);

export function buildAuditStatement(entry: AuditEntry): SqlStatement {
  return {
    sql: `INSERT INTO audit_log (time, github_login, tool, collection, record_id, record_before, record_after) VALUES (?, ?, ?, ?, ?, ?, ?)`,
    params: [
      entry.time,
      entry.githubLogin,
      entry.tool,
      entry.collection,
      entry.recordId,
      jsonOrNull(entry.recordBefore),
      jsonOrNull(entry.recordAfter),
    ],
  };
}

export function buildDatasetInsertStatements(dataset: Dataset): SqlStatement[] {
  const entityRows = new Map<string, Row[]>();
  const childRows = new Map<string, Row[]>();

  for (const collection of collectionInsertOrder) {
    const mapper = collectionMappers[collection] as CollectionMapper<unknown>;
    const records = dataset.collections[collection] as readonly unknown[];

    records.forEach((record, position) => {
      const rowSet = mapper.toRows(record, position);

      for (const table of mapper.tables) {
        const target = table === mapper.table ? entityRows : childRows;
        const existing = target.get(table) ?? [];
        existing.push(...(rowSet[table] ?? []));
        target.set(table, existing);
      }
    });
  }

  const statements: SqlStatement[] = [];

  for (const collection of collectionInsertOrder) {
    const table = collectionMappers[collection].table;
    statements.push(
      ...buildInsertStatements(table, entityRows.get(table) ?? []),
    );
  }

  for (const collection of collectionInsertOrder) {
    const mapper = collectionMappers[collection] as CollectionMapper<unknown>;

    for (const table of mapper.tables.slice(1)) {
      statements.push(
        ...buildInsertStatements(table, childRows.get(table) ?? []),
      );
    }
  }

  return statements;
}
