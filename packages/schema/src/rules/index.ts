import { collectionDefinitions } from '../collections.ts';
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

export function validateDataset(input: unknown): DatasetViolation[] {
  const parsed = datasetSchema.safeParse(input);

  if (!parsed.success) {
    return parsed.error.issues.map((issue) => schemaViolation(input, issue));
  }

  const dataset: Dataset = parsed.data;

  return [
    ...validateReferences(dataset),
    ...validateLinkage(dataset),
    ...validatePublication(dataset),
    ...validatePublicSafety(dataset),
    ...validateShape(dataset),
  ];
}