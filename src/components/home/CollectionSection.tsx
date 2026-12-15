import { Link } from 'react-router-dom';
import type { Paginated, Product } from '../../types';
import { ProductCard } from '../ui/ProductCard';

interface CollectionSectionProps { data: Paginated<Product> | null; loading: boolean; error: string | null; }

export function CollectionSection({ data, loading, error }: CollectionSectionProps) {
  const products = data?.data ?? [];
  return (
    <section className="bg-[#080808] py-12 md:py-16 lg:py-20">
      <div className="kien-container">
        <div className="mb-7 flex items-end justify-between gap-4 md:mb-9">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-[.25em] text-[#c6ae7a]">KIEN / The latest edit</p>
            <h2 className="mt-2 font-display text-3xl font-black uppercase tracking-tight text-white md:text-4xl">New Arrivals</h2>
          </div>
          <Link to="/new" className="mb-1 inline-flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.16em] text-[#c6ae7a] transition-colors hover:text-white">View All <span>→</span></Link>
        </div>
        {loading ? (
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4">{Array.from({ length: 4 }).map((_, i) => <div key={i} className="aspect-[4/5] animate-pulse bg-[#171717]" />)}</div>
        ) : error ? (
          <p className="text-sm text-white/55">Products are unavailable right now. Please try again shortly.</p>
        ) : products.length === 0 ? (
          <p className="text-sm text-white/55">New KIEN products are on the way.</p>
        ) : (
          <div className="kien-home-products grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 md:grid-cols-3 xl:grid-cols-4 xl:gap-x-5">
            {products.slice(0, 4).map(p => <ProductCard key={p.id} product={p} theme="dark" />)}
          </div>
        )}
      </div>
    </section>
  );
}
