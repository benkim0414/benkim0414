import {
  datasetSchema,
  validateDataset,
  type Dataset,
  type DatasetViolation,
} from '../src/index.ts';
import {
  buildDatasetInsertStatements,
  buildSnapshotStatements,
  type SqlStatement,
} from '../src/d1/write.ts';
import { renderSqlScript } from '../src/d1/render-sql.ts';

export type ImportSqlResult =
  | {
      readonly ok: true;
      readonly dataset: Dataset;
      readonly etag: string;
      readonly statements: readonly SqlStatement[];
      readonly sql: string;
    }
  | {
      readonly ok: false;
      readonly violations: readonly DatasetViolation[];
    };

const importEtag = async (dataset: Dataset): Promise<string> => {
  const bytes = new TextEncoder().encode(JSON.stringify(dataset));
  const digest = await crypto.subtle.digest('SHA-256', bytes);
  const hex = Array.from(new Uint8Array(digest))
    .map((byte) => byte.toString(16).padStart(2, '0'))
    .join('');

  return `"${hex}"`;
};

export async function buildImportSql(input: unknown): Promise<ImportSqlResult> {
  const violations = validateDataset(input);

  if (violations.length > 0) {
    return { ok: false, violations };
  }

  const dataset = datasetSchema.parse(input);
  const etag = await importEtag(dataset);
  const statements = [
    ...buildDatasetInsertStatements(dataset),
    ...buildSnapshotStatements(dataset, etag),
  ];

  return {
    ok: true,
    dataset,
    etag,
    statements,
    sql: renderSqlScript(statements),
  };
}

const usage = `Usage: node packages/schema/scripts/build-import-sql.ts [seed.json] [--out import.sql]

Validates the seed data set with the shared schema and rules, then writes
import SQL for the D1 tables and the current snapshot row.

Defaults:
  seed.json  tmp/data-backend/seed.json
  output     stdout
`;

const findWorkspaceRoot = (
  existsSync: (path: string) => boolean,
  join: (...parts: string[]) => string,
  dirname: (path: string) => string,
  start: string,
): string => {
  let current = start;

  while (!existsSync(join(current, 'pnpm-workspace.yaml'))) {
    const parent = dirname(current);

    if (parent === current) {
      return start;
    }

    current = parent;
  }

  return current;
};

export async function main(argv: readonly string[]): Promise<number> {
  const { existsSync, mkdirSync, readFileSync, writeFileSync } = await import(
    /* @vite-ignore */ 'node:fs'
  );
  const { dirname, join, resolve } = await import(
    /* @vite-ignore */ 'node:path'
  );

  let seedPath: string | undefined;
  let outputPath: string | undefined;

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];

    if (argument === '--help' || argument === '-h') {
      process.stdout.write(usage);
      return 0;
    }

    if (argument === '--out' || argument === '-o') {
      outputPath = argv[index + 1];
      index += 1;
      continue;
    }

    if (argument.startsWith('-')) {
      process.stderr.write(`Unknown option: ${argument}\n${usage}`);
      return 1;
    }

    if (seedPath !== undefined) {
      process.stderr.write(`Unexpected argument: ${argument}\n${usage}`);
      return 1;
    }

    seedPath = argument;
  }

  const workspaceRoot = findWorkspaceRoot(
    existsSync,
    join,
    dirname,
    process.cwd(),
  );
  const inputPath = resolve(
    seedPath ?? join(workspaceRoot, 'tmp/data-backend/seed.json'),
  );

  let input: unknown;

  try {
    input = JSON.parse(readFileSync(inputPath, 'utf8'));
  } catch (error) {
    process.stderr.write(
      `Cannot read seed JSON at ${inputPath}: ${
        error instanceof Error ? error.message : String(error)
      }\n`,
    );
    return 1;
  }

  const result = await buildImportSql(input);

  if (!result.ok) {
    process.stderr.write(
      `${JSON.stringify(
        { ok: false, violations: result.violations },
        null,
        2,
      )}\n`,
    );
    return 1;
  }

  if (outputPath === undefined) {
    process.stdout.write(result.sql);
    return 0;
  }

  const resolvedOutput = resolve(outputPath);
  mkdirSync(dirname(resolvedOutput), { recursive: true });
  writeFileSync(resolvedOutput, result.sql, 'utf8');
  process.stdout.write(
    `Wrote ${result.statements.length} statements to ${resolvedOutput}\n`,
  );

  return 0;
}

const invokedDirectly =
  typeof process !== 'undefined' &&
  typeof process.argv?.[1] === 'string' &&
  process.argv[1].endsWith('build-import-sql.ts');

if (invokedDirectly) {
  main(process.argv.slice(2))
    .then((exitCode) => {
      process.exitCode = exitCode;
    })
    .catch((error: unknown) => {
      process.stderr.write(
        `${error instanceof Error ? error.stack : String(error)}\n`,
      );
      process.exitCode = 1;
    });
}
