import type { CollectionName } from '../../collections.ts';
import type { DatasetCollections } from '../../dataset.ts';

export type SqlValue = string | number | null;

export type Row = Record<string, SqlValue>;

export type RowSet = Record<string, Row[]>;

export interface SqlStatement {
  readonly sql: string;
  readonly params: SqlValue[];
}

export interface D1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta?: unknown;
}

export interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<D1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<D1Result<T>>;
}

export interface D1Database {
  prepare(sql: string): D1PreparedStatement;
  batch<T = Record<string, unknown>>(
    statements: D1PreparedStatement[],
  ): Promise<D1Result<T>[]>;
}

export type CollectionRecord<
  C extends CollectionName = CollectionName,
> = DatasetCollections[C][number];

export interface CollectionMapper<T> {
  readonly collection: CollectionName;
  readonly table: string;
  readonly primaryKey: string;
  readonly tables: readonly string[];
  readonly ownerColumns: Readonly<Record<string, string>>;
  toRows(record: T, position: number): RowSet;
  fromRows(rows: Readonly<Record<string, readonly Row[]>>): T[];
}

export const rowsFor = (
  rows: Readonly<Record<string, readonly Row[]>>,
  table: string,
): readonly Row[] => rows[table] ?? [];

export const byPosition = (rows: readonly Row[]): Row[] =>
  [...rows].sort(
    (left, right) => Number(left.position) - Number(right.position),
  );

export const text = (row: Row, column: string): string =>
  String(row[column]);

export const integer = (row: Row, column: string): number =>
  Number(row[column]);

export const flag = (row: Row, column: string): boolean =>
  Number(row[column]) === 1;

export const optionalText = (
  row: Row,
  column: string,
): string | undefined => {
  const value = row[column];
  return value === null || value === undefined ? undefined : String(value);
};

export const optionalNumber = (
  row: Row,
  column: string,
): number | undefined => {
  const value = row[column];
  return value === null || value === undefined ? undefined : Number(value);
};

export const booleanValue = (value: boolean): number => (value ? 1 : 0);
