import { McpServer } from '@modelcontextprotocol/server';

import type { D1Database } from '@benkim0414/schema/d1';

import { registerTools } from './tools/index.ts';

export interface McpServerDeps {
  readonly db: D1Database;
  readonly githubLogin: string;
  readonly now: () => Date;
}

export function createMcpServer(deps: McpServerDeps): McpServer {
  const server = new McpServer({
    name: 'portfolio-data',
    version: '1.0.0',
  });

  registerTools(server, deps);

  return server;
}
