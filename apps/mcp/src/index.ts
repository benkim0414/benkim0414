import {
  OAuthResourceServer,
  type AuthorizationServerBinding,
} from '@cloudflare/workers-oauth-provider';
import { env } from 'cloudflare:workers';

import { createMcpHandler, getMcpAuthContext } from 'agents/mcp/server';

import type { D1Database } from '@benkim0414/schema/d1';

import { createMcpServer } from './server.ts';

interface AuthProps {
  readonly githubLogin?: string;
  readonly login?: string;
  readonly username?: string;
  readonly userId?: string;
}

export interface Env {
  DB: D1Database;
  AUTH: AuthorizationServerBinding<AuthProps>;
  MCP_SERVER_URL?: string;
  AUTH_SERVER_URL?: string;
}

const githubLoginFrom = (
  props: Record<string, unknown> | undefined,
): string => {
  if (!props) {
    return 'unknown';
  }

  for (const key of ['githubLogin', 'login', 'username', 'userId']) {
    const value = props[key];

    if (typeof value === 'string' && value.length > 0) {
      return value;
    }
  }

  return 'unknown';
};

const workerEnv = env as unknown as Env;

const mcpHandler = createMcpHandler(() => {
  const props = getMcpAuthContext()?.props;

  return createMcpServer({
    db: workerEnv.DB,
    githubLogin: githubLoginFrom(props),
    now: () => new Date(),
  });
});

export default new OAuthResourceServer<Env, AuthProps>({
  resourceMetadata: {
    resource: workerEnv.MCP_SERVER_URL ?? 'https://mcp.test/mcp',
    authorization_servers: [workerEnv.AUTH_SERVER_URL ?? 'https://auth.test'],
  },
  validateToken: (env) => env.AUTH.validateToken,
  handler: {
    fetch(request, env, ctx) {
      return mcpHandler(request, env, ctx);
    },
  },
});
