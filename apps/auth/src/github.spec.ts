import { describe, expect, it, vi } from 'vitest';

import {
  GITHUB_AUTHORIZE_URL,
  GITHUB_TOKEN_URL,
  GITHUB_USER_URL,
  buildGitHubAuthorizeUrl,
  exchangeGitHubCode,
  fetchGitHubUser,
  isLoginAllowed,
} from './github';

describe('GitHub OAuth endpoints', () => {
  it('builds the GitHub authorize address with PKCE and state', () => {
    const url = new URL(
      buildGitHubAuthorizeUrl({
        clientId: 'client-id',
        redirectUri: 'https://auth.example.com/callback',
        state: 'state-123',
        codeChallenge: 'challenge-123',
      }),
    );

    expect(`${url.origin}${url.pathname}`).toBe(GITHUB_AUTHORIZE_URL);
    expect(url.searchParams.get('client_id')).toBe('client-id');
    expect(url.searchParams.get('redirect_uri')).toBe(
      'https://auth.example.com/callback',
    );
    expect(url.searchParams.get('state')).toBe('state-123');
    expect(url.searchParams.get('code_challenge')).toBe('challenge-123');
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('scope')).toBe('read:user');
    expect(url.searchParams.get('allow_signup')).toBe('false');
  });

  it('exchanges the authorization code for a GitHub access token', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ access_token: 'gho_test', token_type: 'bearer' }),
    );

    const token = await exchangeGitHubCode(
      {
        clientId: 'client-id',
        clientSecret: 'client-secret',
        redirectUri: 'https://auth.example.com/callback',
      },
      'code-123',
      'verifier-123',
      fetchMock as unknown as typeof fetch,
    );

    expect(token).toBe('gho_test');
    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(GITHUB_TOKEN_URL);
    expect(init.method).toBe('POST');
    expect(new Headers(init.headers).get('Accept')).toBe('application/json');
    const body = new URLSearchParams(String(init.body));
    expect(body.get('client_id')).toBe('client-id');
    expect(body.get('client_secret')).toBe('client-secret');
    expect(body.get('code')).toBe('code-123');
    expect(body.get('code_verifier')).toBe('verifier-123');
    expect(body.get('redirect_uri')).toBe('https://auth.example.com/callback');
  });

  it('fails when GitHub rejects the code exchange', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ error: 'bad_verification_code' }),
    );

    await expect(
      exchangeGitHubCode(
        {
          clientId: 'client-id',
          clientSecret: 'client-secret',
          redirectUri: 'https://auth.example.com/callback',
        },
        'bad-code',
        'verifier-123',
        fetchMock as unknown as typeof fetch,
      ),
    ).rejects.toThrow(/bad_verification_code/);
  });

  it('reads the signed-in GitHub user', async () => {
    const fetchMock = vi.fn(async () =>
      Response.json({ id: 42, login: 'benkim0414' }),
    );

    await expect(
      fetchGitHubUser('gho_test', fetchMock as unknown as typeof fetch),
    ).resolves.toEqual({ id: 42, login: 'benkim0414' });

    const [url, init] = fetchMock.mock.calls[0] as unknown as [
      string,
      RequestInit,
    ];
    expect(url).toBe(GITHUB_USER_URL);
    const headers = new Headers(init.headers);
    expect(headers.get('Authorization')).toBe('Bearer gho_test');
    expect(headers.get('User-Agent')).toBe('benkim0414-auth');
  });
});

describe('one-login check', () => {
  it('permits the configured login without regard to case', () => {
    expect(isLoginAllowed('benkim0414', 'benkim0414')).toBe(true);
    expect(isLoginAllowed('BenKim0414', 'benkim0414')).toBe(true);
  });

  it('refuses every other login', () => {
    expect(isLoginAllowed('someone-else', 'benkim0414')).toBe(false);
    expect(isLoginAllowed('', 'benkim0414')).toBe(false);
    expect(isLoginAllowed('benkim0414', '')).toBe(false);
  });
});
