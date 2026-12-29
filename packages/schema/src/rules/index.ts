import {
  collectionDefinitions,
  getCollectionDefinition,
  type CollectionName,
} from '../collections.ts';
import {
  datasetSchema,
  type Dataset,
  type DatasetViolation,
} from '../dataset.ts';
import { validateLinkage } from './linkage.ts';
import { validatePublication } from './publication.ts';
import { validatePublicSafety } from './public-safety.ts';
import { validateReferences } from './references.ts';
import { validateShape } from './shape.ts';

export { validateLinkage } from './linkage.ts';
export { validatePublication } from './publication.ts';
export {
  collectEvidenceText,
  prohibitedPublicEvidencePatterns,
  validatePublicSafety,
} from './public-safety.ts';
export { validateReferences } from './references.ts';
export { isRealCalendarDate, validateShape } from './shape.ts';

interface SchemaIssue {
  readonly path: readonly PropertyKey[];
  readonly message: string;
}

const collectionNameAt = (path: readonly PropertyKey[]): string =>
  path[0] === 'collections' && typeof path[1] === 'string'
    ? path[1]
    : 'dataset';

const recordIdAt = (
  input: unknown,
  collection: string,
  index: number | undefined,
): string => {
  if (index === undefined) {
    return '$';
  }

  const definition = collectionDefinitions.find(
    (candidate) => candidate.name === collection,
  );
  const collections =
    input && typeof input === 'object'
      ? (input as { collections?: unknown }).collections
      : undefined;
  const records =
    collections && typeof collections === 'object'
      ? (collections as Record<string, unknown>)[collection]
      : undefined;
  const record = Array.isArray(records) ? records[index] : undefined;
  const id =
    definition && record && typeof record === 'object'
      ? (record as Record<string, unknown>)[definition.idField]
      : undefined;

  return typeof id === 'string' ? id : `${collection}[${index}]`;
};

const schemaViolation = (
  input: unknown,
  issue: SchemaIssue,
): DatasetViolation => {
  const collection = collectionNameAt(issue.path);
  const collectionIndex =
    issue.path[0] === 'collections' && typeof issue.path[2] === 'number'
      ? issue.path[2]
      : undefined;
  const field =
    issue.path[0] === 'collections'
      ? issue.path
          .slice(collectionIndex === undefined ? 2 : 3)
          .map(String)
          .join('.') || '$'
      : issue.path.map(String).join('.') || '$';

  return {
    rule: 'schema',
    collection,
    recordId: recordIdAt(input, collection, collectionIndex),
    field,
    message: issue.message,
  };
};

export type RecordValidation =
  | { readonly ok: true; readonly record: Readonly<Record<string, unknown>> }
  | { readonly ok: false; readonly violations: readonly DatasetViolation[] };

/** Checks one record against its schema. The parsed record has no unknown fields. */
export function validateRecord(
  collection: CollectionName,
  input: unknown,
): RecordValidation {
  const { idField, schema } = getCollectionDefinition(collection);
  const parsed = schema.safeParse(input);

  if (parsed.success) {
    return { ok: true, record: parsed.data as Record<string, unknown> };
  }

  const id =
    input && typeof input === 'object'
      ? (input as Record<string, unknown>)[idField]
      : undefined;

  return {
    ok: false,
    violations: parsed.error.issues.map((issue) => ({
      rule: 'schema',
      collection,
      recordId: typeof id === 'string' ? id : '$',
      field: issue.path.map(String).join('.') || '$',
      message: issue.message,
    })),
  };
}

/** Runs each data set rule. The caller must pass records that match their schema. */
export function validateDatasetRules(dataset: Dataset): DatasetViolation[] {
  return [
    ...validateReferences(dataset),
    ...validateLinkage(dataset),
    ...validatePublication(dataset),
    ...validatePublicSafety(dataset),
    ...validateShape(dataset),
  ];
}

export function validateDataset(input: unknown): DatasetViolation[] {
  const parsed = datasetSchema.safeParse(input);

  if (!parsed.success) {
    return parsed.error.issues.map((issue) => schemaViolation(input, issue));
  }

  return validateDatasetRules(parsed.data);
}
