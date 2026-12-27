export const GITHUB_AUTHORIZE_URL = 'https://github.com/login/oauth/authorize';
export const GITHUB_TOKEN_URL = 'https://github.com/login/oauth/access_token';
export const GITHUB_USER_URL = 'https://api.github.com/user';
export const GITHUB_USER_AGENT = 'benkim0414-auth';

const GITHUB_SCOPE = 'read:user';

export interface GitHubAuthorizeOptions {
  clientId: string;
  redirectUri: string;
  state: string;
  codeChallenge: string;
}

export interface GitHubOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface GitHubUser {
  id: number;
  login: string;
}

export function buildGitHubAuthorizeUrl(
  options: GitHubAuthorizeOptions,
): string {
  const url = new URL(GITHUB_AUTHORIZE_URL);
  url.searchParams.set('client_id', options.clientId);
  url.searchParams.set('redirect_uri', options.redirectUri);
  url.searchParams.set('state', options.state);
  url.searchParams.set('scope', GITHUB_SCOPE);
  url.searchParams.set('code_challenge', options.codeChallenge);
  url.searchParams.set('code_challenge_method', 'S256');
  url.searchParams.set('allow_signup', 'false');
  return url.toString();
}

export async function exchangeGitHubCode(
  config: GitHubOAuthConfig,
  code: string,
  codeVerifier: string,
  fetchFn: typeof fetch = fetch,
): Promise<string> {
  const response = await fetchFn(GITHUB_TOKEN_URL, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': GITHUB_USER_AGENT,
    },
    body: new URLSearchParams({
      client_id: config.clientId,
      client_secret: config.clientSecret,
      code,
      redirect_uri: config.redirectUri,
      code_verifier: codeVerifier,
    }).toString(),
  });

  const body = (await response.json().catch(() => null)) as {
    access_token?: unknown;
    error?: unknown;
  } | null;

  if (!response.ok || typeof body?.access_token !== 'string') {
    const reason =
      typeof body?.error === 'string' ? body.error : `HTTP ${response.status}`;
    throw new Error(`GitHub code exchange failed: ${reason}`);
  }

  return body.access_token;
}

export async function fetchGitHubUser(
  accessToken: string,
  fetchFn: typeof fetch = fetch,
): Promise<GitHubUser> {
  const response = await fetchFn(GITHUB_USER_URL, {
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${accessToken}`,
      'User-Agent': GITHUB_USER_AGENT,
      'X-GitHub-Api-Version': '2022-11-28',
    },
  });

  if (!response.ok) {
    throw new Error(`GitHub user request failed: HTTP ${response.status}`);
  }

  const body = (await response.json()) as {
    id?: unknown;
    login?: unknown;
  };

  if (typeof body.id !== 'number' || typeof body.login !== 'string') {
    throw new Error('GitHub user response has no id and login');
  }

  return { id: body.id, login: body.login };
}

export function isLoginAllowed(
  login: string,
  configuredLogin: string,
): boolean {
  const allowed = configuredLogin.trim().toLowerCase();
  return allowed.length > 0 && login.trim().toLowerCase() === allowed;
}

export function createPkceVerifier(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(32));
  return base64Url(bytes);
}

export async function createPkceChallenge(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest(
    'SHA-256',
    new TextEncoder().encode(verifier),
  );
  return base64Url(new Uint8Array(digest));
}

function base64Url(bytes: Uint8Array): string {
  let binary = '';
  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }
  return btoa(binary)
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}
