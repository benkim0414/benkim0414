import {
  syntheticDataset,
  syntheticPortfolioDataset,
} from '@benkim0414/schema/fixtures';
import { afterEach, beforeEach, vi } from 'vitest';

import { API_TIMEOUT_MS, loadPortfolioData } from './load-portfolio-data';

const API_URL = 'https://api.example.test';
const SNAPSHOT_REQUEST = '/data/snapshot.json';

type Handler = (init?: RequestInit) => Promise<Response>;

const json =
  (body: unknown, status = 200): Handler =>
  () =>
    Promise.resolve(new Response(JSON.stringify(body), { status }));

function stubFetch(handlers: { api: Handler; snapshot?: Handler }) {
  const fetchMock = vi.fn((input: string, init?: RequestInit) =>
    input === SNAPSHOT_REQUEST
      ? (handlers.snapshot ?? json(syntheticDataset))(init)
      : handlers.api(init),
  );
  vi.stubGlobal('fetch', fetchMock);

  return () => fetchMock.mock.calls.map(([input]) => input);
}

/** Does not answer until the caller stops the request. */
const noAnswer: Handler = (init) =>
  new Promise((_resolve, reject) => {
    init?.signal?.addEventListener('abort', () =>
      reject(new DOMException('Aborted', 'AbortError')),
    );
  });

describe('loadPortfolioData', () => {
  beforeEach(() => {
    vi.stubEnv('VITE_DATA_API_URL', API_URL);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('uses the API response and does not request the fallback snapshot', async () => {
    const requests = stubFetch({ api: json(syntheticPortfolioDataset) });

    await expect(loadPortfolioData()).resolves.toEqual(
      syntheticPortfolioDataset,
    );
    expect(requests()).toEqual([`${API_URL}/v1/snapshot`]);
  });

  it('accepts an API address with a trailing slash', async () => {
    vi.stubEnv('VITE_DATA_API_URL', `${API_URL}/`);
    const requests = stubFetch({ api: json(syntheticPortfolioDataset) });

    await loadPortfolioData();

    expect(requests()).toEqual([`${API_URL}/v1/snapshot`]);
  });

  it.each<[string, Handler]>([
    ['a network error', () => Promise.reject(new TypeError('Failed to fetch'))],
    ['an error status', json({ message: 'Unavailable' }, 503)],
    ['an error status with a valid body', json(syntheticPortfolioDataset, 500)],
    ['a body that is not JSON', () => Promise.resolve(new Response('<html>'))],
    [
      'a body that fails schema validation',
      json({ ...syntheticPortfolioDataset, version: 2 }),
    ],
  ])('uses the fallback snapshot after %s', async (_cause, api) => {
    const requests = stubFetch({ api });

    await expect(loadPortfolioData()).resolves.toEqual(syntheticDataset);
    expect(requests()).toEqual([`${API_URL}/v1/snapshot`, SNAPSHOT_REQUEST]);
  });

  it('uses the fallback snapshot when the API does not answer in 2 seconds', async () => {
    vi.useFakeTimers();
    const requests = stubFetch({ api: noAnswer });
    const result = loadPortfolioData();

    expect(API_TIMEOUT_MS).toBe(2_000);
    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS - 1);
    expect(requests()).toHaveLength(1);

    await vi.advanceTimersByTimeAsync(1);
    await expect(result).resolves.toEqual(syntheticDataset);
  });

  it('applies the time limit to a response body that does not end', async () => {
    vi.useFakeTimers();
    stubFetch({
      api: (init) =>
        Promise.resolve({
          ok: true,
          json: () => noAnswer(init),
        } as unknown as Response),
    });
    const result = loadPortfolioData();

    await vi.advanceTimersByTimeAsync(API_TIMEOUT_MS);
    await expect(result).resolves.toEqual(syntheticDataset);
  });

  it.each<[string, Handler]>([
    ['is missing', json({}, 404)],
    ['fails schema validation', json({ version: 1 })],
  ])('rejects when the fallback snapshot %s', async (_cause, snapshot) => {
    stubFetch({ api: json({}, 503), snapshot });

    await expect(loadPortfolioData()).rejects.toThrow();
  });

  it('does not request the fallback snapshot after the caller stops the load', async () => {
    const requests = stubFetch({ api: noAnswer });
    const controller = new AbortController();
    const result = loadPortfolioData(controller.signal);

    controller.abort();

    await expect(result).rejects.toThrow();
    expect(requests()).toHaveLength(1);
  });

  it('uses the synthetic data set when the build has no API address', async () => {
    vi.stubEnv('VITE_DATA_API_URL', '');
    const requests = stubFetch({ api: json({}, 503) });

    await expect(loadPortfolioData()).resolves.toEqual(
      syntheticPortfolioDataset,
    );
    expect(requests()).toEqual([]);
  });
});
