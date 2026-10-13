import { useCallback, useEffect, useRef, useState } from 'react';
import { kienApi, type ProductQuery } from '../services/api';
import type { Category, Paginated, Product } from '../types';

interface AsyncState<T> {
  data: T | null;
  loading: boolean;
  error: string | null;
}

/**
 * Runs an async loader with abort support and standard loading/error state.
 * Re-runs when the deps change. Never falls back to mock data.
 */
export function useAsync<T>(loader: (signal: AbortSignal) => Promise<T>, deps: unknown[]) {
  const [state, setState] = useState<AsyncState<T>>({ data: null, loading: true, error: null });
  const loaderRef = useRef(loader);
  loaderRef.current = loader;

  useEffect(() => {
    const controller = new AbortController();
    setState(prev => ({ ...prev, loading: true, error: null }));
    loaderRef.current(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        const message =
          err instanceof DOMException && err.name === 'AbortError'
            ? null
            : err instanceof Error
              ? err.message
              : 'Something went wrong. Please try again.';
        setState({ data: null, loading: false, error: message ?? 'Something went wrong. Please try again.' });
      });
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const reload = useCallback(() => {
    setState(prev => ({ ...prev, loading: true, error: null }));
    const controller = new AbortController();
    loaderRef.current(controller.signal)
      .then(data => {
        if (!controller.signal.aborted) setState({ data, loading: false, error: null });
      })
      .catch((err: unknown) => {
        if (controller.signal.aborted) return;
        setState({ data: null, loading: false, error: err instanceof Error ? err.message : 'Something went wrong.' });
      });
  }, []);

  return { ...state, reload };
}

/** Product list for a query. Single page; pass limit for pagination. */
export function useProducts(query: ProductQuery) {
  return useAsync<Paginated<Product>>(signal => kienApi.products.list(query, signal), [JSON.stringify(query)]);
}

export function useProduct(slug: string | undefined) {
  return useAsync<Product>(signal => kienApi.products.bySlug(slug ?? '', signal), [slug]);
}

export function useCategories(world: 'sport' | 'lifestyle') {
  return useAsync<Category[]>(signal => kienApi.categories(world, signal), [world]);
}
