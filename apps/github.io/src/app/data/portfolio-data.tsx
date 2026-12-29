import type { Dataset } from '@benkim0414/schema';
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactElement,
  type ReactNode,
} from 'react';

import { derivePortfolioData, type PortfolioData } from './derive';
import { loadPortfolioData } from './load-portfolio-data';

export type PortfolioDataState =
  | { readonly status: 'loading' }
  | { readonly status: 'error'; readonly retry: () => void }
  | { readonly status: 'ready'; readonly data: PortfolioData };

const LOADING_STATE: PortfolioDataState = { status: 'loading' };

const PortfolioDataContext = createContext<PortfolioDataState | null>(null);

/** Loads the data set once and gives it to the pages. */
export function PortfolioDataProvider({
  children,
}: {
  children: ReactNode;
}): ReactElement {
  const [state, setState] = useState<PortfolioDataState>(LOADING_STATE);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    loadPortfolioData(signal)
      .then(derivePortfolioData)
      .then(
        (data) => {
          if (!signal.aborted) {
            setState({ status: 'ready', data });
          }
        },
        () => {
          if (!signal.aborted) {
            setState({
              status: 'error',
              retry: () => {
                setState(LOADING_STATE);
                setAttempt((current) => current + 1);
              },
            });
          }
        },
      );

    return () => controller.abort();
  }, [attempt]);

  return <PortfolioDataContext value={state}>{children}</PortfolioDataContext>;
}

/** Gives a known data set without a load. Tests and stories use it. */
export function StaticPortfolioDataProvider({
  children,
  dataset,
}: {
  children: ReactNode;
  dataset: Dataset;
}): ReactElement {
  const state = useMemo<PortfolioDataState>(
    () => ({ status: 'ready', data: derivePortfolioData(dataset) }),
    [dataset],
  );

  return <PortfolioDataContext value={state}>{children}</PortfolioDataContext>;
}

export function usePortfolioDataState(): PortfolioDataState {
  const state = useContext(PortfolioDataContext);

  if (state === null) {
    throw new Error(
      'usePortfolioDataState must be used within a PortfolioDataProvider.',
    );
  }

  return state;
}

/** Use only below a component that waits for the ready state. */
export function usePortfolioData(): PortfolioData {
  const state = usePortfolioDataState();

  if (state.status !== 'ready') {
    throw new Error(
      'usePortfolioData was used before the portfolio data is ready.',
    );
  }

  return state.data;
}
