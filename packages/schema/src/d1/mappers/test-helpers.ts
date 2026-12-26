import {
  applyD1Migrations,
  env,
  reset,
  type D1Migration,
} from 'cloudflare:test';

import { buildInsertStatements, type SqlStatement } from '../write.ts';
import type {
  CollectionMapper,
  D1Database,
  Row,
} from './types.ts';

const testEnv = env as unknown as {
  DB: D1Database;
  TEST_MIGRATIONS: D1Migration[];
};

export const testDb: D1Database = testEnv.DB;
export const testMigrations: D1Migration[] = testEnv.TEST_MIGRATIONS;

export async function resetDatabase(): Promise<void> {
  await reset();
  await applyD1Migrations(testDb, testMigrations);
}

export async function runStatements(
  db: D1Database,
  statements: readonly SqlStatement[],
): Promise<void> {
  for (const statement of statements) {
    await db
      .prepare(statement.sql)
      .bind(...statement.params)
      .run();
  }
}

export async function insertRecord<T>(
  db: D1Database,
  mapper: CollectionMapper<T>,
  record: T,
  position: number,
): Promise<void> {
  const rowSet = mapper.toRows(record, position);

  for (const table of mapper.tables) {
    const statements = buildInsertStatements(table, rowSet[table] ?? []);
    await runStatements(db, statements);
  }
}

export async function roundTrip<T>(
  db: D1Database,
  mapper: CollectionMapper<T>,
  record: T,
  position: number,
): Promise<T[]> {
  await insertRecord(db, mapper, record, position);

  const rowsByTable: Record<string, Row[]> = {};

  for (const table of mapper.tables) {
    const result = await db
      .prepare(`SELECT * FROM ${table} ORDER BY position ASC, rowid ASC`)
      .all<Row>();
    rowsByTable[table] = result.results;
  }

  return mapper.fromRows(rowsByTable);
}
