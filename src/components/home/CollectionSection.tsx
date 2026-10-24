import { Link } from 'react-router-dom';
import type { Paginated, Product } from '../../types';
import { ProductCard } from '../ui/ProductCard';

interface CollectionSectionProps {
  data: Paginated<Product> | null;
  loading: boolean;
  error: string | null;
}

/** Compact product grid: 2 cols on mobile, 3 on tablet, 4 on large desktop. */
export function CollectionSection({ data, loading, error }: CollectionSectionProps) {
  const products = data?.data ?? [];

  return (
    <section className="bg-kien-black py-14 lg:py-20">
      <div className="kien-container">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-white/40">The Collection</p>
            <h2 className="mt-2 font-display text-2xl md:text-3xl font-bold uppercase tracking-tight text-white">
              Shop KIEN
            </h2>
          </div>
          <Link
            to="/new"
            className="text-xs font-bold uppercase tracking-widest text-kien-royal hover:text-white transition-colors"
          >
            View All
          </Link>
        </div>

        {loading ? (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="aspect-[4/5] bg-kien-graphite animate-pulse" aria-hidden />
            ))}
          </div>
        ) : error ? (
          <p className="text-sm text-white/50">
            Products are unavailable right now. Please try again shortly.
          </p>
        ) : products.length === 0 ? (
          <p className="text-sm text-white/50">New KIEN products are on the way.</p>
        ) : (
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-4 gap-4 lg:gap-6">
            {products.map(p => (
              <ProductCard key={p.id} product={p} theme="dark" />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
