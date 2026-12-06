'use client';

import { useEffect } from 'react';

import { reportError } from '@/libs/sentry';

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    reportError(error, { tags: { boundary: 'global' } });
  }, [error]);

  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col items-center justify-center gap-4">
        <h1 className="text-xl font-semibold">Something went wrong · Une erreur est survenue</h1>
        <button type="button" className="underline" onClick={reset}>
          Try again · Réessayer
        </button>
      </body>
    </html>
  );
}
