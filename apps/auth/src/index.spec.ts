import type { ClientInfo } from '@cloudflare/workers-oauth-provider';
import { env, exports } from 'cloudflare:workers';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { GITHUB_TOKEN_URL, GITHUB_USER_URL } from './github';
import { authorizationServerFor, type AuthEnv } from './index';

const ISSUER = 'https://auth.example.com';
const RESOURCE = 'https://mcp.example.workers.dev/mcp';
const CLIENT_REDIRECT_URI = 'https://client.example.com/callback';
const CODE_VERIFIER = 'dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk';
const CODE_CHALLENGE = 'E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM';

const authEnv = env as unknown as AuthEnv;

function cookiePairs(response: Response): string[] {
  const headers = response.headers as Headers & {
    getSetCookie?: () => string[];
  };
  const values = headers.getSetCookie?.() ?? [
    response.headers.get('set-cookie') ?? '',
  ];

  return values
    .flatMap((value) => value.split(/,(?=\s*__Host-)/))
    .map((value) => value.split(';')[0]?.trim())
    .filter((value): value is string => Boolean(value));
}

function upstreamCookie(response: Response): string {
  const cookies = cookiePairs(response).filter((cookie) =>
    cookie.startsWith('__Host-oauth-upstream-'),
  );
  if (cookies.length === 0) {
    throw new Error('Missing upstream binding cookie');
  }
  return cookies.join('; ');
}

async function registerClient(): Promise<ClientInfo> {
  const oauth = authorizationServerFor(
    authEnv,
    new Request(`${ISSUER}/`),
  ).getOAuthApi(authEnv);

  return oauth.createClient({
    clientName: 'Test MCP client',
    redirectUris: [CLIENT_REDIRECT_URI],
    tokenEndpointAuthMethod: 'none',
    grantTypes: ['authorization_code', 'refresh_token'],
    responseTypes: ['code'],
  });
}

function authorizeUrl(clientId: string): string {
  const url = new URL(`${ISSUER}/authorize`);
  url.searchParams.set('response_type', 'code');
  url.searchParams.set('client_id', clientId);
  url.searchParams.set('redirect_uri', CLIENT_REDIRECT_URI);
  url.searchParams.set('state', 'client-state');
  url.searchParams.set('scope', 'mcp:read mcp:write');
  url.searchParams.set('code_challenge', CODE_CHALLENGE);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('resource', RESOURCE);
  return url.toString();
}

async function startConsent(client: ClientInfo): Promise<{
  handle: string;
  cookie: string;
}> {
  const response = await exports.default.fetch(
    new Request(authorizeUrl(client.clientId), { redirect: 'manual' }),
  );
  expect(response.status).toBe(200);
  const html = await response.text();
  const handle = /name="handle" value="([^"]+)"/.exec(html)?.[1];
  if (!handle) {
    throw new Error('Consent page has no transaction handle');
  }
  const cookie = cookiePairs(response).join('; ');
  return { handle, cookie };
}

async function approveConsent(
  client: ClientInfo,
): Promise<{ state: string; cookie: string }> {
  const { handle, cookie } = await startConsent(client);
  const form = new URLSearchParams();
  form.set('handle', handle);
  form.set('decision', 'approve');
  form.append('scope', 'mcp:read');
  form.append('scope', 'mcp:write');

  const response = await exports.default.fetch(
    new Request(`${ISSUER}/authorize`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        Cookie: cookie,
      },
      body: form.toString(),
      redirect: 'manual',
    }),
  );

  expect(response.status).toBe(302);
  const location = new URL(response.headers.get('location') ?? '');
  expect(`${location.origin}${location.pathname}`).toBe(
    'https://github.com/login/oauth/authorize',
  );
  const state = location.searchParams.get('state');
  if (!state) {
    throw new Error('GitHub redirect has no state');
  }
  return { state, cookie: upstreamCookie(response) };
}

function mockGitHubUser(login: string, id: number): void {
  const fetchMock = vi.fn(async (input: Request | string | URL) => {
    const url = String(input);
    if (url === GITHUB_TOKEN_URL) {
      return Response.json({ access_token: 'gho_test', token_type: 'bearer' });
    }
    if (url === GITHUB_USER_URL) {
      return Response.json({ id, login });
    }
    return new Response('Unexpected request', { status: 500 });
  });
  vi.stubGlobal('fetch', fetchMock);
}

async function completeCallback(
  client: ClientInfo,
  githubLogin: string,
  githubId: number,
): Promise<Response> {
  const { state, cookie } = await approveConsent(client);
  mockGitHubUser(githubLogin, githubId);
  const callback = new URL(`${ISSUER}/callback`);
  callback.searchParams.set('code', 'github-code');
  callback.searchParams.set('state', state);

  return exports.default.fetch(
    new Request(callback, {
      headers: { Cookie: cookie },
      redirect: 'manual',
    }),
  );
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('GitHub sign-in grant', () => {
  it('gives the configured GitHub login a grant', async () => {
    const client = await registerClient();

    const response = await completeCallback(client, 'benkim0414', 42);

    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location') ?? '');
    expect(`${location.origin}${location.pathname}`).toBe(CLIENT_REDIRECT_URI);
    expect(location.searchParams.get('code')).toBeTruthy();
    expect(location.searchParams.get('state')).toBe('client-state');
    expect(location.searchParams.get('iss')).toBe(ISSUER);

    const oauth = authorizationServerFor(authEnv).getOAuthApi(authEnv);
    const grants = await oauth.listUserGrants('42');
    expect(grants.items).toHaveLength(1);
    expect(grants.items[0]).toMatchObject({
      clientId: client.clientId,
      userId: '42',
      scope: ['mcp:read', 'mcp:write'],
    });

    const tokenResponse = await exports.default.fetch(
      new Request(`${ISSUER}/oauth/token`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          client_id: client.clientId,
          code: location.searchParams.get('code') ?? '',
          redirect_uri: CLIENT_REDIRECT_URI,
          code_verifier: CODE_VERIFIER,
          resource: RESOURCE,
        }).toString(),
        redirect: 'manual',
      }),
    );
    expect(tokenResponse.status).toBe(200);
    const tokenBody = (await tokenResponse.json()) as {
      access_token?: string;
      scope?: string;
    };
    expect(tokenBody.access_token).toBeTruthy();
    expect(tokenBody.scope?.split(' ')).toEqual(
      expect.arrayContaining(['mcp:read', 'mcp:write']),
    );

    const validated = await exports.default.validateToken(
      RESOURCE,
      tokenBody.access_token ?? '',
    );
    expect(validated).toMatchObject({
      userId: '42',
      scope: ['mcp:read', 'mcp:write'],
      props: { login: 'benkim0414' },
    });
  });

  it('refuses another GitHub login without a grant', async () => {
    const client = await registerClient();

    const response = await completeCallback(client, 'someone-else', 99);

    expect(response.status).toBe(302);
    const location = new URL(response.headers.get('location') ?? '');
    expect(`${location.origin}${location.pathname}`).toBe(CLIENT_REDIRECT_URI);
    expect(location.searchParams.get('error')).toBe('access_denied');
    expect(location.searchParams.get('code')).toBeNull();

    const oauth = authorizationServerFor(authEnv).getOAuthApi(authEnv);
    const grants = await oauth.listUserGrants('99');
    expect(grants.items).toHaveLength(0);
  });
});
