import { moduleDataset } from './build-dataset';

const apiBase = process.env.DATA_API_URL ?? 'http://127.0.0.1';
const describeWithApi = process.env.DATA_API_URL ? describe : describe.skip;

describeWithApi('data backend import verification', () => {
  it('returns the module data set from the snapshot endpoint', async () => {
    const response = await fetch(new URL('/v1/snapshot', apiBase));

    expect(response.ok).toBe(true);
    await expect(response.json()).resolves.toEqual(moduleDataset);
  });
});