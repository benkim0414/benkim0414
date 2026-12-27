export function parseAllowedOrigins(
  configured: string | undefined,
): readonly string[] {
  return (configured ?? '')
    .split(',')
    .map((origin) => origin.trim())
    .filter((origin) => origin.length > 0);
}

export function isOriginAllowed(
  origin: string | null,
  configured: string | undefined,
): boolean {
  return origin !== null && parseAllowedOrigins(configured).includes(origin);
}

export function getCorsHeaders(
  origin: string | null,
  configured: string | undefined,
): Headers {
  const headers = new Headers();

  if (origin === null || !isOriginAllowed(origin, configured)) {
    return headers;
  }

  headers.set('Access-Control-Allow-Origin', origin);
  headers.set('Vary', 'Origin');
  return headers;
}
