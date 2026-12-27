import {
  collectionNames,
  getCollectionDefinition,
  type CollectionName,
  type Dataset,
} from '@benkim0414/schema';
import {
  readSnapshot,
  type D1Database,
  type SnapshotRow,
} from '@benkim0414/schema/d1';

import { getCorsHeaders } from './cors.ts';

export interface Env {
  readonly DB: D1Database;
  readonly CORS_ALLOWED_ORIGINS?: string;
}

const cacheControl = 'no-cache';
const jsonContentType = 'application/json; charset=utf-8';
const textContentType = 'text/plain; charset=utf-8';
const allowedMethods = 'GET, HEAD, OPTIONS';

const missingSnapshotEtag = '"missing-snapshot"';
const methodNotAllowedEtag = '"method-not-allowed"';
const notFoundEtag = '"not-found"';
const badRequestEtag = '"bad-request"';
const internalErrorEtag = '"internal-error"';
const preflightEtag = '"cors-preflight"';

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const corsHeaders = getCorsHeaders(
      request.headers.get('Origin'),
      env.CORS_ALLOWED_ORIGINS,
    );
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return preflightResponse(corsHeaders);
    }

    if (method !== 'GET' && method !== 'HEAD') {
      return textResponse(request, 'Method Not Allowed', {
        status: 405,
        etag: methodNotAllowedEtag,
        corsHeaders,
        extraHeaders: { Allow: allowedMethods },
      });
    }

    return routeRead(request, env, corsHeaders);
  },
};

async function routeRead(
  request: Request,
  env: Env,
  corsHeaders: Headers,
): Promise<Response> {
  const segments = new URL(request.url).pathname
    .split('/')
    .filter((segment) => segment.length > 0);

  if (segments[0] !== 'v1') {
    return textResponse(request, 'Not Found', {
      status: 404,
      etag: notFoundEtag,
      corsHeaders,
    });
  }

  if (segments.length === 2 && segments[1] === 'snapshot') {
    return withSnapshot(request, env, corsHeaders, (snapshot) => {
      if (isNotModified(request, snapshot.etag)) {
        return notModifiedResponse(snapshot.etag, corsHeaders);
      }

      return jsonResponse(request, snapshot.data, snapshot.etag, corsHeaders);
    });
  }

  if (segments.length === 2 && isCollectionName(segments[1])) {
    return collectionResponse(request, env, corsHeaders, segments[1]);
  }

  if (segments.length === 3 && isCollectionName(segments[1])) {
    let id: string;
    try {
      id = decodeURIComponent(segments[2]);
    } catch {
      return textResponse(request, 'Bad Request', {
        status: 400,
        etag: badRequestEtag,
        corsHeaders,
      });
    }

    return recordResponse(request, env, corsHeaders, segments[1], id);
  }

  return textResponse(request, 'Not Found', {
    status: 404,
    etag: notFoundEtag,
    corsHeaders,
  });
}

function collectionResponse(
  request: Request,
  env: Env,
  corsHeaders: Headers,
  collection: CollectionName,
): Promise<Response> {
  return withSnapshot(request, env, corsHeaders, (snapshot) => {
    if (isNotModified(request, snapshot.etag)) {
      return notModifiedResponse(snapshot.etag, corsHeaders);
    }

    const dataset = parseSnapshot(snapshot);
    const records: unknown = dataset.collections[collection];

    if (!Array.isArray(records)) {
      throw new Error(`Snapshot collection is not an array: ${collection}`);
    }

    return jsonResponse(
      request,
      JSON.stringify(records),
      snapshot.etag,
      corsHeaders,
    );
  });
}

function recordResponse(
  request: Request,
  env: Env,
  corsHeaders: Headers,
  collection: CollectionName,
  id: string,
): Promise<Response> {
  return withSnapshot(request, env, corsHeaders, (snapshot) => {
    const dataset = parseSnapshot(snapshot);
    const definition = getCollectionDefinition(collection);
    const records: unknown = dataset.collections[collection];

    if (!Array.isArray(records)) {
      throw new Error(`Snapshot collection is not an array: ${collection}`);
    }

    const record = (records as readonly Record<string, unknown>[]).find(
      (candidate) => String(candidate[definition.idField]) === id,
    );

    if (record === undefined) {
      return textResponse(request, 'Not Found', {
        status: 404,
        etag: notFoundEtag,
        corsHeaders,
      });
    }

    if (isNotModified(request, snapshot.etag)) {
      return notModifiedResponse(snapshot.etag, corsHeaders);
    }

    return jsonResponse(
      request,
      JSON.stringify(record),
      snapshot.etag,
      corsHeaders,
    );
  });
}

async function withSnapshot(
  request: Request,
  env: Env,
  corsHeaders: Headers,
  handler: (snapshot: SnapshotRow) => Response,
): Promise<Response> {
  try {
    const snapshot = await readSnapshot(env.DB);

    if (snapshot === undefined) {
      return textResponse(request, 'Not Found', {
        status: 404,
        etag: missingSnapshotEtag,
        corsHeaders,
      });
    }

    return handler(snapshot);
  } catch {
    return textResponse(request, 'Internal Server Error', {
      status: 500,
      etag: internalErrorEtag,
      corsHeaders,
    });
  }
}

function parseSnapshot(snapshot: SnapshotRow): Dataset {
  return JSON.parse(snapshot.data) as Dataset;
}

function isCollectionName(value: string): value is CollectionName {
  return (collectionNames as readonly string[]).includes(value);
}

function isNotModified(request: Request, etag: string): boolean {
  const header = request.headers.get('If-None-Match');

  if (header === null) {
    return false;
  }

  const expected = weakEtagValue(etag);
  return header.split(',').some((candidate) => {
    const value = candidate.trim();
    return value === '*' || weakEtagValue(value) === expected;
  });
}

function weakEtagValue(value: string): string {
  return value.startsWith('W/') ? value.slice(2) : value;
}

function baseHeaders(
  etag: string,
  corsHeaders: Headers,
  contentType?: string,
): Headers {
  const headers = new Headers(corsHeaders);
  headers.set('ETag', etag);
  headers.set('Cache-Control', cacheControl);

  if (contentType !== undefined) {
    headers.set('Content-Type', contentType);
  }

  return headers;
}

function jsonResponse(
  request: Request,
  body: string,
  etag: string,
  corsHeaders: Headers,
): Response {
  return new Response(request.method === 'HEAD' ? null : body, {
    status: 200,
    headers: baseHeaders(etag, corsHeaders, jsonContentType),
  });
}

function notModifiedResponse(etag: string, corsHeaders: Headers): Response {
  return new Response(null, {
    status: 304,
    headers: baseHeaders(etag, corsHeaders),
  });
}

function preflightResponse(corsHeaders: Headers): Response {
  const headers = baseHeaders(preflightEtag, corsHeaders);

  if (headers.has('Access-Control-Allow-Origin')) {
    headers.set('Access-Control-Allow-Methods', allowedMethods);
  }

  return new Response(null, { status: 204, headers });
}

function textResponse(
  request: Request,
  body: string,
  options: {
    readonly status: number;
    readonly etag: string;
    readonly corsHeaders: Headers;
    readonly extraHeaders?: Readonly<Record<string, string>>;
  },
): Response {
  const headers = baseHeaders(
    options.etag,
    options.corsHeaders,
    textContentType,
  );

  for (const [name, value] of Object.entries(options.extraHeaders ?? {})) {
    headers.set(name, value);
  }

  return new Response(request.method === 'HEAD' ? null : body, {
    status: options.status,
    headers,
  });
}
