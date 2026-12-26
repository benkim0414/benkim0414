import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import { applyDatasetChange } from '../write.ts';
import { collectionNameSchema, errorResult, jsonResult } from './shared.ts';

export function registerUpsertRecord(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'upsert_record',
    {
      description:
        'Validate and insert or replace one record. A valid write is public immediately and writes an audit row.',
      inputSchema: z.object({
        collection: collectionNameSchema,
        record: z.record(z.string(), z.unknown()),
        position: z.number().int().min(0).optional(),
      }),
    },
    async ({ collection, record, position }) => {
      const result = await applyDatasetChange(deps.db, deps, {
        type: 'upsert',
        tool: 'upsert_record',
        collection,
        record,
        position,
      });

      if (!result.ok) {
        return errorResult({ ok: false, violations: result.violations });
      }

      return jsonResult({
        ok: true,
        collection: result.collection,
        recordId: result.recordId,
      });
    },
  );
}
