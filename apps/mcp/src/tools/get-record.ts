import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import type { McpServerDeps } from '../server.ts';
import {
  collectionNameSchema,
  findRecord,
  jsonResult,
  missingRecordResult,
  recordsIn,
} from './shared.ts';

export function registerGetRecord(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'get_record',
    {
      description: 'Get one record from a collection by its id.',
      inputSchema: z.object({
        collection: collectionNameSchema,
        id: z.string().min(1),
      }),
    },
    async ({ collection, id }) => {
      const records = await recordsIn(deps.db, collection);
      const record = findRecord(records, collection, id);

      if (!record) {
        return missingRecordResult(collection, id);
      }

      return jsonResult({ collection, record });
    },
  );
}
