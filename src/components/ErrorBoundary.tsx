import React from 'react';

/**
 * Last-resort render boundary for the storefront.
 *
 * - A render error anywhere below this boundary shows a branded, recoverable
 *   fallback instead of an unmounted (white) page.
 * - Lazy-route chunk load failures (e.g. a stale cached index.html pointing
 *   at hashed assets that a new deploy removed) surface here too; the
 *   Reload button fetches fresh HTML and resolves the mismatch.
 * - The error is logged to the console (never to any remote service) so it
 *   can be diagnosed from DevTools.
 */
interface ErrorBoundaryProps {
  children: React.ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: unknown, info: unknown) {
    // eslint-disable-next-line no-console
    console.error('[KIEN] The store failed to render:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-white px-6 text-center">
          <h1 className="text-2xl font-bold tracking-tight">Something went wrong</h1>
          <p className="text-sm text-kien-grey max-w-md">
            The KIEN Sports store could not load this page. Your bag and orders are safe.
            Please try again in a moment.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="bg-kien-black text-white px-5 py-2.5 text-sm font-semibold hover:bg-kien-black/85 transition-colors"
            >
              Reload page
            </button>
            <a
              href="/"
              className="border border-kien-light-grey px-5 py-2.5 text-sm font-semibold hover:border-kien-black transition-colors"
            >
              Go to homepage
            </a>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
