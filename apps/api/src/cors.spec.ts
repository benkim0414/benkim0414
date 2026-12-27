import { describe, expect, it } from 'vitest';

import {
  getCorsHeaders,
  isOriginAllowed,
  parseAllowedOrigins,
} from './cors.ts';

const siteOrigin = 'https://benkim0414.github.io';
const localOrigin = 'http://localhost:4200';
const configured = `${siteOrigin}, ${localOrigin}`;

describe('parseAllowedOrigins', () => {
  it('keeps the configured order with the site origin first', () => {
    expect(parseAllowedOrigins(configured)).toStrictEqual([
      siteOrigin,
      localOrigin,
    ]);
  });

  it('ignores blank entries and surrounding whitespace', () => {
    expect(parseAllowedOrigins(` ${siteOrigin}, , `)).toStrictEqual([
      siteOrigin,
    ]);
    expect(parseAllowedOrigins(undefined)).toStrictEqual([]);
  });
});

describe('isOriginAllowed', () => {
  it('accepts a listed origin', () => {
    expect(isOriginAllowed(siteOrigin, configured)).toBe(true);
    expect(isOriginAllowed(localOrigin, configured)).toBe(true);
  });

  it('rejects an unlisted origin', () => {
    expect(isOriginAllowed('https://unlisted.test', configured)).toBe(false);
  });

  it('rejects a request without an Origin header', () => {
    expect(isOriginAllowed(null, configured)).toBe(false);
  });
});

describe('getCorsHeaders', () => {
  it('echoes a listed origin and varies the response on Origin', () => {
    const headers = getCorsHeaders(siteOrigin, configured);

    expect(headers.get('Access-Control-Allow-Origin')).toBe(siteOrigin);
    expect(headers.get('Vary')).toBe('Origin');
  });

  it('omits CORS headers for an unlisted origin', () => {
    const headers = getCorsHeaders('https://unlisted.test', configured);

    expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(headers.get('Vary')).toBeNull();
  });

  it('omits CORS headers when the request has no Origin', () => {
    const headers = getCorsHeaders(null, configured);

    expect(headers.get('Access-Control-Allow-Origin')).toBeNull();
    expect(headers.get('Vary')).toBeNull();
  });
});
