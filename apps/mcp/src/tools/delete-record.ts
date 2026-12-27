import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import { applyDatasetChange } from '../write.ts';
import { collectionNameSchema, errorResult, jsonResult } from './shared.ts';

export function registerDeleteRecord(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'delete_record',
    {
      description:
        'Delete one record. The delete is rejected when the remaining data set is invalid.',
      inputSchema: z.object({
        collection: collectionNameSchema,
        id: z.string().min(1),
      }),
    },
    async ({ collection, id }) => {
      const result = await applyDatasetChange(deps.db, deps, {
        type: 'delete',
        tool: 'delete_record',
        collection,
        id,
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
