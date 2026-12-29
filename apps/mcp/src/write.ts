import {
  getCollectionDefinition,
  validateDatasetRules,
  validateRecord,
  type CollectionName,
  type Dataset,
  type DatasetViolation,
} from '@benkim0414/schema';
import {
  buildAuditStatement,
  buildDeleteStatements,
  buildReorderStatements,
  buildSnapshotStatements,
  buildUpsertStatements,
  readDataset,
  readSnapshot,
  type CollectionRecord,
  type D1Database,
} from '@benkim0414/schema/d1';

export interface WriteIdentity {
  readonly githubLogin: string;
  readonly now: () => Date;
}

export type DatasetChange =
  | {
      readonly type: 'upsert';
      readonly tool: string;
      readonly collection: CollectionName;
      readonly record: unknown;
      readonly position?: number;
    }
  | {
      readonly type: 'delete';
      readonly tool: string;
      readonly collection: CollectionName;
      readonly id: string;
    }
  | {
      readonly type: 'reorder';
      readonly tool: string;
      readonly collection: CollectionName;
      readonly ids: readonly string[];
    };

export interface WriteSuccess {
  readonly ok: true;
  readonly collection: CollectionName;
  readonly recordId: string;
  readonly recordBefore: unknown;
  readonly recordAfter: unknown;
}

export interface WriteFailure {
  readonly ok: false;
  readonly violations: readonly DatasetViolation[];
}

export type WriteResult = WriteSuccess | WriteFailure;

export async function loadCurrentDataset(db: D1Database): Promise<Dataset> {
  const snapshot = await readSnapshot(db);

  if (!snapshot) {
    return readDataset(db);
  }

  try {
    return JSON.parse(snapshot.data) as Dataset;
  } catch {
    return readDataset(db);
  }
}

const idFieldFor = (collection: CollectionName): string =>
  getCollectionDefinition(collection).idField;

const recordIdOf = (collection: CollectionName, record: unknown): string => {
  const idField = idFieldFor(collection);
  const value =
    record && typeof record === 'object'
      ? (record as Record<string, unknown>)[idField]
      : undefined;

  return typeof value === 'string' ? value : '$';
};

const recordsOf = (
  dataset: Dataset,
  collection: CollectionName,
): readonly Record<string, unknown>[] =>
  dataset.collections[collection] as readonly Record<string, unknown>[];

const failure = (
  collection: CollectionName,
  recordId: string,
  field: string,
  rule: string,
  message: string,
): WriteFailure => ({
  ok: false,
  violations: [{ rule, collection, recordId, field, message }],
});

const canonicalJson = (value: unknown): string => {
  if (value === undefined) {
    return 'null';
  }

  if (value === null || typeof value !== 'object') {
    return JSON.stringify(value);
  }

  if (Array.isArray(value)) {
    return `[${value.map((entry) => canonicalJson(entry)).join(',')}]`;
  }

  const entries = Object.entries(value as Record<string, unknown>)
    .filter(([, entry]) => entry !== undefined)
    .sort(([left], [right]) => left.localeCompare(right));

  return `{${entries
    .map(([key, entry]) => `${JSON.stringify(key)}:${canonicalJson(entry)}`)
    .join(',')}}`;
};

export const datasetJsonEquals = (left: unknown, right: unknown): boolean =>
  canonicalJson(left) === canonicalJson(right);

export async function computeSnapshotEtag(dataset: Dataset): Promise<string> {
  const bytes = new TextEncoder().encode(JSON.stringify(dataset));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return `"${hex}"`;
}

const applyUpsert = (
  dataset: Dataset,
  collection: CollectionName,
  record: unknown,
  requestedPosition: number | undefined,
): { dataset: Dataset; position: number; recordBefore: unknown } => {
  const records = recordsOf(dataset, collection);
  const idField = idFieldFor(collection);
  const id =
    record && typeof record === 'object'
      ? (record as Record<string, unknown>)[idField]
      : undefined;
  const existingIndex =
    typeof id === 'string'
      ? records.findIndex((candidate) => candidate[idField] === id)
      : -1;
  const recordBefore = existingIndex >= 0 ? records[existingIndex] : null;
  const nextRecords = [...records];

  if (existingIndex >= 0) {
    nextRecords.splice(existingIndex, 1);
  }

  const position = Math.max(
    0,
    Math.min(
      requestedPosition ??
        (existingIndex >= 0 ? existingIndex : nextRecords.length),
      nextRecords.length,
    ),
  );
  nextRecords.splice(position, 0, record as Record<string, unknown>);

  return {
    dataset: {
      ...dataset,
      collections: {
        ...dataset.collections,
        [collection]: nextRecords,
      },
    } as Dataset,
    position,
    recordBefore,
  };
};

const applyDelete = (
  dataset: Dataset,
  collection: CollectionName,
  id: string,
): { dataset: Dataset; recordBefore: unknown } | WriteFailure => {
  const records = recordsOf(dataset, collection);
  const idField = idFieldFor(collection);
  const existingIndex = records.findIndex((record) => record[idField] === id);

  if (existingIndex < 0) {
    return failure(
      collection,
      id,
      idField,
      'record.missing',
      `${collection} record "${id}" does not exist.`,
    );
  }

  const recordBefore = records[existingIndex];

  return {
    dataset: {
      ...dataset,
      collections: {
        ...dataset.collections,
        [collection]: records.filter((record) => record[idField] !== id),
      },
    } as Dataset,
    recordBefore,
  };
};

const applyReorder = (
  dataset: Dataset,
  collection: CollectionName,
  ids: readonly string[],
):
  | { dataset: Dataset; recordBefore: unknown; recordAfter: unknown }
  | WriteFailure => {
  const records = recordsOf(dataset, collection);
  const idField = idFieldFor(collection);
  const recordsById = new Map(
    records.map((record) => [String(record[idField]), record]),
  );
  const uniqueIds = new Set(ids);
  const missing = ids.filter((id) => !recordsById.has(id));

  if (
    uniqueIds.size !== ids.length ||
    ids.length !== records.length ||
    missing.length > 0
  ) {
    return failure(
      collection,
      ids.join(','),
      'ids',
      'reorder.ids',
      `Reorder ids must list every ${collection} record exactly once.`,
    );
  }

  const reordered = ids.map(
    (id) => recordsById.get(id) as Record<string, unknown>,
  );

  return {
    dataset: {
      ...dataset,
      collections: {
        ...dataset.collections,
        [collection]: reordered,
      },
    } as Dataset,
    recordBefore: records,
    recordAfter: reordered,
  };
};

export async function applyDatasetChange(
  db: D1Database,
  identity: WriteIdentity,
  change: DatasetChange,
): Promise<WriteResult> {
  let upsertRecord: Readonly<Record<string, unknown>> | undefined;

  if (change.type === 'upsert') {
    const parsed = validateRecord(change.collection, change.record);

    if (!parsed.ok) {
      return parsed;
    }

    upsertRecord = parsed.record;
  }

  const current = await loadCurrentDataset(db);
  let nextDataset: Dataset;
  let recordId: string;
  let recordBefore: unknown;
  let recordAfter: unknown;
  let upsertPosition: number | undefined;

  if (change.type === 'upsert') {
    const applied = applyUpsert(
      current,
      change.collection,
      upsertRecord,
      change.position,
    );
    nextDataset = applied.dataset;
    recordId = recordIdOf(change.collection, upsertRecord);
    recordBefore = applied.recordBefore;
    recordAfter = upsertRecord;
    upsertPosition = applied.position;
  } else if (change.type === 'delete') {
    const applied = applyDelete(current, change.collection, change.id);

    if ('ok' in applied) {
      return applied;
    }

    nextDataset = applied.dataset;
    recordId = change.id;
    recordBefore = applied.recordBefore;
    recordAfter = null;
  } else {
    const applied = applyReorder(current, change.collection, change.ids);

    if ('ok' in applied) {
      return applied;
    }

    nextDataset = applied.dataset;
    recordId = change.ids.join(',');
    recordBefore = applied.recordBefore;
    recordAfter = applied.recordAfter;
  }

  // The stored records passed their schemas when they were written, so a full
  // schema parse here would only use CPU time. validate_dataset still does one.
  const violations = validateDatasetRules(nextDataset);

  if (violations.length > 0) {
    return { ok: false, violations };
  }

  const etag = await computeSnapshotEtag(nextDataset);
  const tableStatements =
    change.type === 'upsert'
      ? buildUpsertStatements(
          change.collection,
          upsertRecord as CollectionRecord<typeof change.collection>,
          upsertPosition ?? 0,
        )
      : change.type === 'delete'
        ? buildDeleteStatements(change.collection, change.id)
        : buildReorderStatements(change.collection, change.ids);
  const statements = [
    ...tableStatements,
    ...buildSnapshotStatements(nextDataset, etag),
    buildAuditStatement({
      time: identity.now().toISOString(),
      githubLogin: identity.githubLogin,
      tool: change.tool,
      collection: change.collection,
      recordId,
      recordBefore,
      recordAfter,
    }),
  ];

  try {
    await db.batch(
      statements.map((statement) =>
        db.prepare(statement.sql).bind(...statement.params),
      ),
    );
  } catch (error) {
    return failure(
      change.collection,
      recordId,
      '$',
      'd1.batch',
      error instanceof Error ? error.message : String(error),
    );
  }

  return {
    ok: true,
    collection: change.collection,
    recordId,
    recordBefore,
    recordAfter,
  };
}
