import {
  AuthorizationError,
  CimdFetchError,
  OAuthAuthorizationServer,
  authorizationErrorRedirect,
} from '@cloudflare/workers-oauth-provider';
import { WorkerEntrypoint } from 'cloudflare:workers';

import { renderConsentPage } from './consent';
import {
  buildGitHubAuthorizeUrl,
  createPkceChallenge,
  createPkceVerifier,
  exchangeGitHubCode,
  fetchGitHubUser,
  isLoginAllowed,
  type GitHubOAuthConfig,
} from './github';

export const SUPPORTED_SCOPES = [
  'mcp:read',
  'mcp:write',
  'offline_access',
] as const;

const DEFAULT_ISSUER = 'https://auth.example.com';
const DEFAULT_MCP_RESOURCE = 'https://mcp.example.workers.dev/mcp';

export interface AuthEnv {
  OAUTH_KV: KVNamespace;
  GITHUB_CLIENT_ID: string;
  GITHUB_CLIENT_SECRET: string;
  ALLOWED_GITHUB_LOGIN: string;
  AUTH_ISSUER?: string;
  MCP_RESOURCE?: string;
  GITHUB_REDIRECT_URI?: string;
}

interface CallbackData {
  verifier: string;
  redirectUri: string;
}

function issuerFor(env: AuthEnv, request?: Request): string {
  if (env.AUTH_ISSUER) {
    return env.AUTH_ISSUER;
  }
  return request ? new URL(request.url).origin : DEFAULT_ISSUER;
}

export function authorizationServerFor(
  env: AuthEnv,
  request?: Request,
): OAuthAuthorizationServer<AuthEnv> {
  return new OAuthAuthorizationServer<AuthEnv>({
    issuer: issuerFor(env, request),
    resources: [env.MCP_RESOURCE ?? DEFAULT_MCP_RESOURCE],
    scopesSupported: [...SUPPORTED_SCOPES],
    clientIdMetadataDocumentEnabled: true,
    clientRegistrationEndpoint: '/oauth/register',
  });
}

function githubConfig(env: AuthEnv, request: Request): GitHubOAuthConfig {
  if (!env.GITHUB_CLIENT_ID || !env.GITHUB_CLIENT_SECRET) {
    throw new Error('GitHub OAuth client credentials are not configured');
  }

  return {
    clientId: env.GITHUB_CLIENT_ID,
    clientSecret: env.GITHUB_CLIENT_SECRET,
    redirectUri:
      env.GITHUB_REDIRECT_URI ?? new URL('/callback', request.url).toString(),
  };
}

function errorResponse(error: unknown): Response {
  if (error instanceof AuthorizationError) {
    if (error.redirectTo) {
      return Response.redirect(error.redirectTo, 302);
    }
    return new Response(error.description, {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  if (error instanceof CimdFetchError) {
    return new Response('This app could not be verified.', {
      status: 400,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }

  throw error;
}

async function showConsent(request: Request, env: AuthEnv): Promise<Response> {
  const oauth = authorizationServerFor(env, request).getOAuthApi(env);

  try {
    const authRequest = await oauth.parseAuthRequest(request);
    const details = await oauth.describeConsent(authRequest);
    const consent = await oauth.beginConsent(authRequest);
    consent.headers.set('Content-Type', 'text/html; charset=utf-8');
    return new Response(renderConsentPage(details, consent.handle), {
      headers: consent.headers,
    });
  } catch (error) {
    return errorResponse(error);
  }
}

async function approveConsent(
  request: Request,
  env: AuthEnv,
): Promise<Response> {
  const oauth = authorizationServerFor(env, request).getOAuthApi(env);
  const form = await request.formData();
  const handle = String(form.get('handle') ?? '');
  const decision = String(form.get('decision') ?? '');

  try {
    if (decision !== 'approve') {
      const denied = await oauth.denyConsent(request, handle);
      return new Response(null, { status: 302, headers: denied.headers });
    }

    const approved = await oauth.approveConsent(request, handle, {
      scope: form.getAll('scope').map(String),
    });
    const verifier = createPkceVerifier();
    const codeChallenge = await createPkceChallenge(verifier);
    const github = githubConfig(env, request);
    const upstream = await oauth.beginUpstream(approved.request, {
      data: {
        verifier,
        redirectUri: github.redirectUri,
      } satisfies CallbackData,
      headers: approved.headers,
    });

    upstream.headers.set(
      'Location',
      buildGitHubAuthorizeUrl({
        clientId: github.clientId,
        redirectUri: github.redirectUri,
        state: upstream.state,
        codeChallenge,
      }),
    );
    return new Response(null, { status: 302, headers: upstream.headers });
  } catch (error) {
    return errorResponse(error);
  }
}

async function githubCallback(
  request: Request,
  env: AuthEnv,
): Promise<Response> {
  const oauth = authorizationServerFor(env, request).getOAuthApi(env);

  try {
    const {
      request: original,
      data,
      headers,
    } = await oauth.finishUpstream<CallbackData>(request);
    const callbackUrl = new URL(request.url);

    if (callbackUrl.searchParams.get('error')) {
      headers.set(
        'Location',
        authorizationErrorRedirect(original, 'access_denied'),
      );
      return new Response(null, { status: 302, headers });
    }

    const code = callbackUrl.searchParams.get('code');
    if (!code) {
      return new Response('Missing GitHub authorization code', {
        status: 400,
        headers: { 'Content-Type': 'text/plain; charset=utf-8' },
      });
    }

    const github = githubConfig(env, request);
    const accessToken = await exchangeGitHubCode(
      { ...github, redirectUri: data.redirectUri },
      code,
      data.verifier,
    );
    const user = await fetchGitHubUser(accessToken);

    if (!isLoginAllowed(user.login, env.ALLOWED_GITHUB_LOGIN)) {
      headers.set(
        'Location',
        authorizationErrorRedirect(
          original,
          'access_denied',
          'This GitHub account is not allowed to sign in.',
        ),
      );
      return new Response(null, { status: 302, headers });
    }

    const { redirectTo } = await oauth.completeAuthorization({
      request: original,
      userId: String(user.id),
      metadata: { login: user.login },
      scope: original.scope,
      props: { login: user.login, githubToken: accessToken },
    });
    headers.set('Location', redirectTo);
    return new Response(null, { status: 302, headers });
  } catch (error) {
    return errorResponse(error);
  }
}

export default class AuthServer extends WorkerEntrypoint<AuthEnv> {
  override fetch(request: Request): Promise<Response> {
    const { pathname } = new URL(request.url);

    if (pathname === '/authorize') {
      if (request.method === 'GET') {
        return showConsent(request, this.env);
      }
      if (request.method === 'POST') {
        return approveConsent(request, this.env);
      }
      return Promise.resolve(
        new Response('Method Not Allowed', {
          status: 405,
          headers: { Allow: 'GET, POST' },
        }),
      );
    }

    if (pathname === '/callback') {
      if (request.method === 'GET') {
        return githubCallback(request, this.env);
      }
      return Promise.resolve(
        new Response('Method Not Allowed', {
          status: 405,
          headers: { Allow: 'GET' },
        }),
      );
    }

    return authorizationServerFor(this.env, request).fetch(
      request,
      this.env,
      this.ctx,
    );
  }

  validateToken(resource: string, token: string) {
    return authorizationServerFor(this.env).validateToken(
      resource,
      token,
      this.env,
    );
  }
}
