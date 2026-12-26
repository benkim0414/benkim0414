import {
  applyD1Migrations,
  createExecutionContext,
  env,
  reset,
  type D1Migration,
} from 'cloudflare:test';

import type { Dataset } from '@benkim0414/schema';
import {
  buildDatasetInsertStatements,
  buildSnapshotStatement,
  type D1Database as SchemaD1Database,
  type SqlStatement,
} from '@benkim0414/schema/d1';
import { syntheticDataset } from '@benkim0414/schema/fixtures';

const testEnv = env as unknown as {
  DB: SchemaD1Database;
  TEST_MIGRATIONS: D1Migration[];
};

export const testDb: SchemaD1Database = testEnv.DB;

export async function resetDatabase(): Promise<void> {
  await reset();
  await applyD1Migrations(
    testDb as unknown as D1Database,
    testEnv.TEST_MIGRATIONS,
  );
}

export async function runStatements(
  db: SchemaD1Database,
  statements: readonly SqlStatement[],
): Promise<void> {
  for (const statement of statements) {
    await db
      .prepare(statement.sql)
      .bind(...statement.params)
      .run();
  }
}

export async function seedDataset(
  dataset: Dataset = syntheticDataset,
  etag = '"seed-etag"',
): Promise<void> {
  await runStatements(testDb, buildDatasetInsertStatements(dataset));
  await runStatements(testDb, [buildSnapshotStatement(dataset, etag)]);
}

export interface JsonRpcResponse {
  readonly jsonrpc: string;
  readonly id: number | string;
  readonly result?: {
    readonly isError?: boolean;
    readonly content?: readonly {
      readonly type: string;
      readonly text: string;
    }[];
    readonly tools?: readonly { readonly name: string }[];
    readonly [key: string]: unknown;
  };
  readonly error?: { readonly code: number; readonly message: string };
}

export async function callMcp(
  handler: (
    request: Request,
    env: unknown,
    ctx: ExecutionContext,
  ) => Promise<Response>,
  body: unknown,
): Promise<{ response: Response; payload: JsonRpcResponse }> {
  const response = await handler(
    new Request('https://mcp.test/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify(body),
    }),
    testEnv,
    createExecutionContext(),
  );
  const text = await response.text();
  const data = text.startsWith('event:')
    ? text
        .split('\n')
        .filter((line) => line.startsWith('data:'))
        .map((line) => line.slice('data:'.length).trim())
        .join('\n')
    : text;

  return {
    response,
    payload: data
      ? (JSON.parse(data) as JsonRpcResponse)
      : ({} as JsonRpcResponse),
  };
}

export function toolPayload(payload: JsonRpcResponse): {
  readonly isError: boolean;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  readonly json: any;
  readonly text: string;
} {
  if (!payload.result) {
    throw new Error(`MCP response has no result: ${JSON.stringify(payload)}`);
  }

  const text = payload.result.content?.[0]?.text ?? '';

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  let json: any;

  try {
    json = text ? JSON.parse(text) : undefined;
  } catch {
    json = undefined;
  }

  return {
    isError: payload.result.isError === true,
    json,
    text,
  };
}
