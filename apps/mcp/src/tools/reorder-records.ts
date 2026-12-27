import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import { applyDatasetChange } from '../write.ts';
import { collectionNameSchema, errorResult, jsonResult } from './shared.ts';

export function registerReorderRecords(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'reorder_records',
    {
      description:
        'Set the order of a collection. The ids array must contain every record exactly once.',
      inputSchema: z.object({
        collection: collectionNameSchema,
        ids: z.array(z.string().min(1)).min(1),
      }),
    },
    async ({ collection, ids }) => {
      const result = await applyDatasetChange(deps.db, deps, {
        type: 'reorder',
        tool: 'reorder_records',
        collection,
        ids,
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
