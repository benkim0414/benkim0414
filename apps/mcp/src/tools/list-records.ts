import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import { collectionNameSchema, jsonResult, recordsIn } from './shared.ts';

export function registerListRecords(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'list_records',
    {
      description: 'List the records in one collection.',
      inputSchema: z.object({ collection: collectionNameSchema }),
    },
    async ({ collection }) => {
      const records = await recordsIn(deps.db, collection);

      return jsonResult({ collection, records });
    },
  );
}
