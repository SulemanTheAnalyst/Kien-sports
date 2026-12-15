import { Link } from 'react-router-dom';
import type { Paginated, Product } from '../../types';
import { ProductCard } from '../ui/ProductCard';

interface CollectionSectionProps { data: Paginated<Product> | null; loading: boolean; error: string | null; }

export function CollectionSection({ data, loading, error }: CollectionSectionProps) {
  const products = data?.data ?? [];
  return (
    <section className="bg-white py-14 lg:py-20">
      <div className="kien-container">
        <div className="mb-8 flex items-end justify-between gap-4">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[0.22em] text-kien-royal">KIEN / Product Edit</p>
            <h2 className="mt-2 font-display text-3xl font-black uppercase tracking-tight text-kien-black md:text-4xl">Start with the essentials</h2>
          </div>
          <Link to="/new" className="text-xs font-bold uppercase tracking-widest text-kien-black hover:text-kien-royal transition-colors">View all <span aria-hidden>→</span></Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">{Array.from({ length: 3 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse rounded-xl bg-kien-aqua-soft" />)}</div>
        ) : error ? (
          <p className="text-sm text-kien-grey">Products are unavailable right now. Please try again shortly.</p>
        ) : products.length === 0 ? (
          <p className="text-sm text-kien-grey">New KIEN products are on the way.</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:gap-6">{products.slice(0, 3).map(p => <ProductCard key={p.id} product={p} />)}</div>
        )}
      </div>
    </section>
  );
}
