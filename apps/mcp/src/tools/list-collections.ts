import type { McpServer } from '@modelcontextprotocol/server';

import { collectionDefinitions } from '@benkim0414/schema';

import type { McpServerDeps } from '../server.ts';
import { loadCurrentDataset } from '../write.ts';
import { jsonResult } from './shared.ts';

export function registerListCollections(
  server: McpServer,
  deps: McpServerDeps,
): void {
  server.registerTool(
    'list_collections',
    {
      description:
        'List the portfolio data collections, their record id fields, and their current record counts.',
    },
    async () => {
      const dataset = await loadCurrentDataset(deps.db);
      const collections = collectionDefinitions.map((definition) => ({
        name: definition.name,
        idField: definition.idField,
        count: (dataset.collections[definition.name] as readonly unknown[])
          .length,
      }));

      return jsonResult({ collections });
    },
  );
}
