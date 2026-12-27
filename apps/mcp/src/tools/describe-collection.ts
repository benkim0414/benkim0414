import type { McpServer } from '@modelcontextprotocol/server';
import { z } from 'zod';

import { getCollectionDefinition } from '@benkim0414/schema';

import { collectionNameSchema, jsonResult } from './shared.ts';

export function registerDescribeCollection(server: McpServer): void {
  server.registerTool(
    'describe_collection',
    {
      description:
        'Return the JSON schema for one collection so a client can build a valid record.',
      inputSchema: z.object({ collection: collectionNameSchema }),
    },
    async ({ collection }) => {
      const definition = getCollectionDefinition(collection);

      return jsonResult({
        name: definition.name,
        idField: definition.idField,
        schema: z.toJSONSchema(definition.schema),
      });
    },
  );
}
