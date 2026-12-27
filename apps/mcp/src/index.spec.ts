import { exports } from 'cloudflare:workers';
import { describe, expect, it } from 'vitest';

describe('MCP resource server', () => {
  it('returns 401 when a request has no token (R20)', async () => {
    const worker = exports as unknown as {
      default: {
        fetch: (request: string, init?: RequestInit) => Promise<Response>;
      };
    };
    const response = await worker.default.fetch('https://mcp.test/mcp', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        accept: 'application/json, text/event-stream',
      },
      body: JSON.stringify({
        jsonrpc: '2.0',
        id: 1,
        method: 'tools/list',
        params: {},
      }),
    });

    expect(response.status).toBe(401);
  });
});
