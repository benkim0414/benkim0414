import type { ConsentDescription } from '@cloudflare/workers-oauth-provider';
import { describe, expect, it } from 'vitest';

import { renderConsentPage } from './consent';

function details(
  overrides: Partial<ConsentDescription> = {},
): ConsentDescription {
  return {
    clientId: 'client-id',
    clientName: 'Example MCP client',
    redirectUri: 'https://client.example.com/callback',
    redirectHost: 'client.example.com',
    redirectIsLoopback: false,
    scope: ['mcp:read', 'mcp:write'],
    ...overrides,
  };
}

describe('renderConsentPage', () => {
  it('shows the client, the redirect host, and each requested scope', () => {
    const html = renderConsentPage(details(), 'handle-123');

    expect(html).toContain('Example MCP client');
    expect(html).toContain('client.example.com');
    expect(html).toContain('mcp:read');
    expect(html).toContain('mcp:write');
    expect(html).toContain('name="handle" value="handle-123"');
    expect(html).toContain('value="approve"');
    expect(html).toContain('value="deny"');
  });

  it('escapes client-controlled text', () => {
    const html = renderConsentPage(
      details({
        clientName: '<script>alert("client")</script>',
        clientDomain: 'client.example.com"><script>alert("domain")</script>',
        redirectHost: 'client.example.com\'><script>alert("host")</script>',
      }),
      'handle-123',
    );

    expect(html).not.toContain('<script>alert("client")</script>');
    expect(html).not.toContain('<script>alert("domain")</script>');
    expect(html).not.toContain('<script>alert("host")</script>');
    expect(html).toContain('&#60;script&#62;');
  });

  it('warns when the redirect goes to a local app', () => {
    const html = renderConsentPage(
      details({ redirectIsLoopback: true, redirectHost: '127.0.0.1' }),
      'handle-123',
    );

    expect(html).toContain('on your computer');
  });
});
