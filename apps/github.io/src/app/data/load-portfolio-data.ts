import { datasetSchema, type Dataset } from '@benkim0414/schema';

export const API_TIMEOUT_MS = 2_000;

async function requestDataset(
  url: string,
  signal?: AbortSignal,
): Promise<Dataset> {
  const response = await fetch(url, { signal });

  if (!response.ok) {
    throw new Error(`The request for ${url} gave status ${response.status}.`);
  }

  return datasetSchema.parse(await response.json());
}

/** The time limit includes the response body. */
async function requestApiDataset(
  apiUrl: string,
  signal?: AbortSignal,
): Promise<Dataset> {
  const controller = new AbortController();
  const stop = () => controller.abort();
  const timer = setTimeout(stop, API_TIMEOUT_MS);
  signal?.addEventListener('abort', stop, { once: true });

  try {
    return await requestDataset(
      `${apiUrl.replace(/\/+$/, '')}/v1/snapshot`,
      controller.signal,
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', stop);
  }
}

/**
 * Loads the data set from the API. If the API does not give a valid data set in
 * time, loads the fallback snapshot. A build without an API address uses the
 * synthetic data set. A release build must have an API address.
 */
export async function loadPortfolioData(
  signal?: AbortSignal,
): Promise<Dataset> {
  // Vite replaces the variable, so that a release bundle omits the fixtures.
  if (!import.meta.env.VITE_DATA_API_URL) {
    const { syntheticPortfolioDataset } =
      await import('@benkim0414/schema/fixtures');

    return syntheticPortfolioDataset;
  }

  try {
    return await requestApiDataset(import.meta.env.VITE_DATA_API_URL, signal);
  } catch {
    signal?.throwIfAborted();

    return requestDataset(
      `${import.meta.env.BASE_URL}data/snapshot.json`,
      signal,
    );
  }
}
