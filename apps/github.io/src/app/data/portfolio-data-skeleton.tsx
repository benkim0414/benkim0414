import { VStack } from '@astryxdesign/core/Layout';
import { Skeleton } from '@astryxdesign/core/Skeleton';
import { VisuallyHidden } from '@astryxdesign/core/VisuallyHidden';
import type { ReactElement } from 'react';

const LOADING_LABEL = 'Loading portfolio data';
const CARD_COUNT = 4;
const FIRST_CARD_INDEX = 3;

/** Holds the content region while the portfolio data loads. */
export function PortfolioDataSkeleton(): ReactElement {
  return (
    <VStack
      aria-busy
      aria-label={LOADING_LABEL}
      as="main"
      gap={4}
      minHeight="100vh"
      paddingBlock={4}
      paddingInline={4}
      width="100%"
    >
      <VisuallyHidden role="status">{LOADING_LABEL}</VisuallyHidden>
      <Skeleton height={32} index={0} width="min(100%, 320px)" />
      <VStack gap={2}>
        <Skeleton height={16} index={1} />
        <Skeleton height={16} index={2} width="75%" />
      </VStack>
      <VStack gap={3}>
        {Array.from({ length: CARD_COUNT }, (_, card) => (
          <Skeleton height={96} index={FIRST_CARD_INDEX + card} key={card} />
        ))}
      </VStack>
    </VStack>
  );
}
