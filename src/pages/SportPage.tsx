import { useEffect, useMemo, useState } from 'react';
import { useParams } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';

import { ProductCard } from '../components/ui/ProductCard';
import {
  LoadingState,
  ErrorState,
  EmptyState,
} from '../components/ui/StateViews';
import { useProducts } from '../hooks/useApi';

type SortOption = 'featured' | 'price-low' | 'price-high' | 'name';

export function SportPage() {
  const { subcategory } = useParams<{ subcategory: string }>();

  const { data, loading, error, reload } = useProducts(
    subcategory
      ? { category: 'sport', subcategory }
      : { category: 'sport' }
  );

  const products = data?.data ?? [];

  const [activeFilter, setActiveFilter] = useState('all');
  const [sort, setSort] = useState<SortOption>('featured');

  useEffect(() => {
    setActiveFilter(subcategory || 'all');
  }, [subcategory]);

  // Build available filters from the actual products.
  const filters = useMemo(() => {
    const categories = Array.from(
      new Set(products.map(product => product.subcategory))
    );

    return [
      { value: 'all', label: 'All Sports' },
      ...categories.map(category => ({
        value: category,
        label: category.replace(/-/g, ' '),
      })),
    ];
  }, [products]);

  // Filter and sort products.
  const visibleProducts = useMemo(() => {
    let result = [...products];

    if (activeFilter !== 'all') {
      result = result.filter(
        product => product.subcategory === activeFilter
      );
    }

    switch (sort) {
      case 'price-low':
        result.sort((a, b) => a.price - b.price);
        break;

      case 'price-high':
        result.sort((a, b) => b.price - a.price);
        break;

      case 'name':
        result.sort((a, b) => a.name.localeCompare(b.name));
        break;

      default:
        result.sort(
          (a, b) => Number(b.isFeatured) - Number(a.isFeatured)
        );
    }

    return result;
  }, [products, activeFilter, sort]);

  return (
    <main className="kien-sports-page">

      {/* =====================================================
          SECTION 01: BLACK EDITORIAL HEADER
         ===================================================== */}

      <section className="kien-sports-hero">
        <div className="kien-sports-hero-container">

          <motion.div
            initial={{ opacity: 0, y: 22 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: 'easeOut' }}
            className="kien-sports-hero-content"
          >
            <p className="kien-sports-eyebrow">
              KIEN / THE COLLECTION
            </p>

            <h1>
              SPORTS<span>.</span>
            </h1>

            <p className="kien-sports-description">
              Performance gear for training, gym and active living.
            </p>
          </motion.div>

        </div>
      </section>


      {/* =====================================================
          SECTION 02: CHAMPAGNE BEIGE PRODUCT COLLECTION
         ===================================================== */}

      <section className="kien-sports-collection">
        <div className="kien-sports-collection-container">

          {/* Collection information */}

          <div className="kien-sports-collection-top">
            <p className="kien-sports-product-count">
              {visibleProducts.length}{' '}
              {visibleProducts.length === 1 ? 'PRODUCT' : 'PRODUCTS'}
            </p>

            <p className="kien-sports-collection-note">
              Designed to move with you
            </p>
          </div>


          {/* Filters and sorting */}

          <div className="kien-sports-toolbar">

            <div className="kien-sports-filters">

              <SlidersHorizontal
                size={17}
                strokeWidth={1.5}
                aria-hidden="true"
              />

              <div className="kien-sports-filter-list">
                {filters.map(filter => (
                  <button
                    key={filter.value}
                    type="button"
                    onClick={() => setActiveFilter(filter.value)}
                    className={`kien-sports-filter ${
                      activeFilter === filter.value ? 'active' : ''
                    }`}
                    aria-pressed={activeFilter === filter.value}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>

            </div>


            {/* Sorting */}

            <label className="kien-sports-sort">
              <span>Sort by:</span>

              <select
                value={sort}
                onChange={event =>
                  setSort(event.target.value as SortOption)
                }
              >
                <option value="featured">Featured</option>
                <option value="price-low">Price: Low to High</option>
                <option value="price-high">Price: High to Low</option>
                <option value="name">Name</option>
              </select>

              <ChevronDown size={15} aria-hidden="true" />
            </label>

          </div>


          {/* Product results */}

          {loading ? (

            <div className="kien-sports-product-grid">
              {Array.from({ length: 4 }).map((_, index) => (
                <div
                  key={index}
                  className="kien-sports-product-skeleton"
                />
              ))}
            </div>

          ) : error ? (

            <div className="kien-sports-state">
              <ErrorState message={error} onRetry={reload} />
            </div>

          ) : visibleProducts.length === 0 ? (

            <div className="kien-sports-state">
              <EmptyState
                title="No products here yet"
                message="New sports products are coming soon. Check back shortly."
              />
            </div>

          ) : (

            <div className="kien-sports-product-grid">
              {visibleProducts.map((product, index) => (
                <motion.div
                  key={product.id}
                  initial={{ opacity: 0, y: 18 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    duration: 0.4,
                    delay: Math.min(index * 0.06, 0.3),
                  }}
                >
                  <ProductCard
                    product={product}
                    theme="champagne"
                  />
                </motion.div>
              ))}
            </div>

          )}

        </div>
      </section>

    </main>
  );
}