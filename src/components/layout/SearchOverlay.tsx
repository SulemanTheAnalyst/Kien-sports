import {useEffect, useRef, useState} from 'react';
import { X, Search as SearchIcon } from 'lucide-react';
import { Link } from 'react-router-dom';
import { kienApi } from '../../services/api';
import { Product } from '../../types';

interface SearchOverlayProps {
  isOpen: boolean;
  onClose: () => void;
}

/**
 * Compact search panel (was: a full-screen white overlay).
 *
 * - Desktop: a panel anchored under the header, aligned to the site layout,
 *   ~600px wide, never taller than 75% of the viewport; results scroll
 *   inside the panel instead of expanding it.
 * - Mobile: edge-to-edge with margins, input + close button always reachable
 *   above the keyboard.
 * - Escape and the close button close the panel; clicking the backdrop does
 *   the same. The input is focused on open.
 * - Remote search is debounced (250ms) and stale requests are aborted, so
 *   older results can never overwrite newer ones.
 */
export function SearchOverlay({ isOpen, onClose }: SearchOverlayProps) {
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<Product[]>([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
    if (!isOpen) {
      setQuery('');
      setResults([]);
      setSearchError(false);
    }
  }, [isOpen]);

  // Escape closes the panel (keyboard interaction preserved).
  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  // Debounced live search via GET /search (with request cancellation).
  useEffect(() => {
    if (query.trim().length < 2) {
      setResults([]);
      setSearching(false);
      setSearchError(false);
      return;
    }
    const controller = new AbortController();
    setSearching(true);
    setSearchError(false);
    const timer = setTimeout(() => {
      kienApi
        .search(query.trim(), 8, controller.signal)
        .then(data => {
          if (!controller.signal.aborted) {
            setResults(data);
            setSearching(false);
          }
        })
        .catch(() => {
          if (!controller.signal.aborted) {
            setSearching(false);
            setSearchError(true);
          }
        });
    }, 250);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  if (!isOpen) return null;

  const popularSearches = ['Backpack', 'Gym Bag', 'Sling', 'Training', 'Lifestyle'];

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label="Search products">
      {/* Backdrop: clicking outside closes the panel. */}
      <button
        type="button"
        aria-label="Close search"
        tabIndex={-1}
        onClick={onClose}
        className="absolute inset-0 w-full h-full bg-kien-black/30 cursor-default"
      />

      {/* Compact panel anchored under the header. */}
      <div className="absolute left-3 right-3 top-0 sm:left-1/2 sm:right-auto sm:-translate-x-1/2 sm:w-full sm:max-w-2xl bg-white shadow-2xl border-b border-kien-light-grey max-h-[min(75vh,640px)] flex flex-col">
        <div className="flex items-center gap-3 flex-shrink-0 border-b border-kien-light-grey px-4 sm:px-5 h-14">
          <SearchIcon className="w-5 h-5 text-kien-grey flex-shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={e => setQuery(e.target.value)}
            placeholder="Search products..."
            aria-label="Search products"
            className="flex-1 bg-transparent text-base font-medium outline-none placeholder:text-kien-grey/50"
          />
          <button onClick={onClose} className="p-2 -mr-1 hover:text-kien-grey transition-colors" aria-label="Close search">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto px-4 sm:px-5 py-5">
          {query.trim().length < 2 ? (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-kien-grey mb-3">
                Popular Searches
              </h3>
              <div className="flex flex-wrap gap-2">
                {popularSearches.map(term => (
                  <button
                    key={term}
                    onClick={() => setQuery(term)}
                    className="px-3.5 py-1.5 border border-kien-light-grey text-sm font-medium hover:border-kien-black transition-colors"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : searchError ? (
            <p className="text-sm text-kien-grey">
              Search is unavailable right now. Please try again.
            </p>
          ) : searching ? (
            <p className="text-sm text-kien-grey">Searching…</p>
          ) : results.length > 0 ? (
            <div>
              <h3 className="text-xs font-bold uppercase tracking-widest text-kien-grey mb-3">
                Products ({results.length})
              </h3>
              <div className="space-y-0.5">
                {results.map(product => (
                  <Link
                    key={product.id}
                    to={`/products/${product.slug}`}
                    onClick={onClose}
                    className="flex items-center gap-4 p-2 -mx-2 group hover:bg-kien-stone transition-colors"
                  >
                    <div className="w-14 h-14 bg-kien-stone flex-shrink-0 overflow-hidden">
                      <img
                        src={product.images[0]}
                        alt={product.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] font-medium uppercase tracking-wider text-kien-grey">
                        {product.category}
                      </p>
                      <h4 className="text-sm font-semibold truncate group-hover:text-kien-grey transition-colors">
                        {product.name}
                      </h4>
                    </div>
                    <p className="text-sm font-bold flex-shrink-0">{formatPrice(product.price)}</p>
                  </Link>
                ))}
              </div>
            </div>
          ) : (
            <p className="text-sm text-kien-grey">
              No results found for &quot;{query}&quot;
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
