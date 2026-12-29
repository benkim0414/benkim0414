import {
  syntheticDataset,
  syntheticPortfolioDataset,
} from '@benkim0414/schema/fixtures';
import { act, fireEvent, render, screen } from '@testing-library/react';
import { StrictMode, type ReactElement } from 'react';
import { afterEach, vi } from 'vitest';

import { loadPortfolioData } from './load-portfolio-data';
import {
  PortfolioDataProvider,
  StaticPortfolioDataProvider,
  usePortfolioData,
  usePortfolioDataState,
} from './portfolio-data';

vi.mock('./load-portfolio-data', () => ({ loadPortfolioData: vi.fn() }));

const loadMock = vi.mocked(loadPortfolioData);

function StateProbe(): ReactElement {
  const state = usePortfolioDataState();

  return (
    <>
      <output>
        {state.status === 'ready'
          ? `ready: ${state.data.skills.length}`
          : state.status}
      </output>
      {state.status === 'error' ? (
        <button onClick={state.retry} type="button">
          Retry
        </button>
      ) : null}
    </>
  );
}

function SkillCount(): ReactElement {
  return <output>{usePortfolioData().skills.length}</output>;
}

describe('PortfolioDataProvider', () => {
  afterEach(() => {
    loadMock.mockReset();
  });

  it('gives a loading state and then the derived data', async () => {
    loadMock.mockResolvedValue(syntheticPortfolioDataset);
    render(
      <PortfolioDataProvider>
        <StateProbe />
      </PortfolioDataProvider>,
    );

    expect(screen.getByText('loading')).toBeTruthy();
    expect(
      await screen.findByText(
        `ready: ${syntheticPortfolioDataset.collections.skills.length}`,
      ),
    ).toBeTruthy();
  });

  it('gives an error state that can load the data again', async () => {
    loadMock.mockRejectedValueOnce(new Error('No data'));
    loadMock.mockResolvedValueOnce(syntheticDataset);
    render(
      <PortfolioDataProvider>
        <StateProbe />
      </PortfolioDataProvider>,
    );

    fireEvent.click(await screen.findByRole('button', { name: 'Retry' }));

    expect(screen.getByText('loading')).toBeTruthy();
    expect(await screen.findByText('ready: 2')).toBeTruthy();
  });

  it('gives an error state when the data cannot be derived', async () => {
    loadMock.mockResolvedValue({
      ...syntheticDataset,
      collections: {
        ...syntheticDataset.collections,
        'highlighted-skills': [{ skillId: 'missing' }],
      },
    });
    render(
      <PortfolioDataProvider>
        <StateProbe />
      </PortfolioDataProvider>,
    );

    expect(await screen.findByText('error')).toBeTruthy();
  });

  it('stops the load when it unmounts', () => {
    loadMock.mockReturnValue(new Promise(() => undefined));
    const { unmount } = render(
      <PortfolioDataProvider>
        <StateProbe />
      </PortfolioDataProvider>,
    );

    unmount();

    expect(loadMock.mock.calls[0][0]?.aborted).toBe(true);
  });

  it('ignores the stopped load of a Strict Mode remount', async () => {
    loadMock.mockImplementation((signal) =>
      signal?.aborted
        ? Promise.reject(new Error('Aborted'))
        : Promise.resolve(syntheticDataset),
    );
    render(
      <StrictMode>
        <PortfolioDataProvider>
          <StateProbe />
        </PortfolioDataProvider>
      </StrictMode>,
    );

    await act(async () => undefined);

    expect(screen.getByText('ready: 2')).toBeTruthy();
  });
});

describe('usePortfolioData', () => {
  it('gives the data of a static provider in the first render', () => {
    render(
      <StaticPortfolioDataProvider dataset={syntheticDataset}>
        <SkillCount />
      </StaticPortfolioDataProvider>,
    );

    expect(screen.getByText('2')).toBeTruthy();
  });

  it('rejects use before the data is ready or without a provider', () => {
    const consoleError = vi
      .spyOn(console, 'error')
      .mockImplementation(() => undefined);
    loadMock.mockReturnValue(new Promise(() => undefined));

    expect(() =>
      render(
        <PortfolioDataProvider>
          <SkillCount />
        </PortfolioDataProvider>,
      ),
    ).toThrow('before the portfolio data is ready');
    expect(() => render(<SkillCount />)).toThrow('PortfolioDataProvider');

    consoleError.mockRestore();
    loadMock.mockReset();
  });
});
