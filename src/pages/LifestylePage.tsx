import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ProductCard } from '../components/ui/ProductCard';
import { LoadingState, ErrorState, EmptyState } from '../components/ui/StateViews';
import { useProducts } from '../hooks/useApi';

export function LifestylePage() {
  const { subcategory } = useParams<{ subcategory: string }>();
  const { data, loading, error, reload } = useProducts(subcategory ? { category: 'lifestyle', subcategory } : { category: 'lifestyle' });
  const products = data?.data ?? [];
  const total = data?.total ?? 0;

  return (
    <main className="bg-white">
      <section className="bg-kien-stone py-16 md:py-24">
        <div className="kien-container">
          <motion.div initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5 }}>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[0.24em] text-kien-black">KIEN / The Collection</p>
            <h1 className="font-display text-display font-black uppercase tracking-tight text-kien-black">Lifestyle<span className="text-kien-black">.</span></h1>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-kien-dark md:text-base">Versatile, functional and considered essentials for everyday life.</p>
          </motion.div>
        </div>
      </section>
      <section className="kien-section">
        <div className="kien-container">
          {loading ? <LoadingState label="Loading Products" /> : error ? <ErrorState message={error} onRetry={reload} /> : (
            <>
              <div className="mb-8 flex items-center justify-between border-b border-kien-light-grey pb-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-kien-grey">{total} {total === 1 ? 'Product' : 'Products'}</p>
                <span className="text-xs text-kien-grey">Made for everyday movement</span>
              </div>
              {products.length === 0 ? <EmptyState title="No products here yet" message="New lifestyle products are coming soon. Check back shortly." /> : (
                <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 lg:gap-x-7">
                  {products.map((product, index) => <motion.div key={product.id} initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, delay: Math.min(index * 0.06, 0.3) }}><ProductCard product={product} /></motion.div>)}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </main>
  );
}
