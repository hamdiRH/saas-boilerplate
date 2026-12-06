'use client';

import { useEffect } from 'react';

import { ErrorView } from '@/components/layout/error-view';
import { reportError } from '@/libs/sentry';

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { tags: { boundary: 'route' } });
  }, [error]);

  return <ErrorView digest={error.digest} onRetry={reset} />;
}
