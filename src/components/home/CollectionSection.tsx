import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, SlidersHorizontal } from 'lucide-react';
import type { Paginated, Product } from '../../types';
import { ProductCard } from '../ui/ProductCard';

interface CollectionSectionProps {
  data: Paginated<Product> | null;
  loading: boolean;
  error: string | null;
}

type CategoryFilter = 'all' | 'sport' | 'lifestyle';
type SortOption = 'featured' | 'price-low' | 'price-high' | 'name';

export function CollectionSection({
  data,
  loading,
  error,
}: CollectionSectionProps) {
  const [category, setCategory] = useState<CategoryFilter>('all');
  const [sort, setSort] = useState<SortOption>('featured');

  const products = data?.data ?? [];

  const visibleProducts = useMemo(() => {
    let result = [...products];

    if (category !== 'all') {
      result = result.filter(product => product.category === category);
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
    }

    return result;
  }, [products, category, sort]);

  return (
    <section className="kien-product-showcase">
      <div className="kien-showcase-container">

        {/* Section heading */}
        <div className="kien-showcase-heading">
          <div>
            <p className="kien-showcase-eyebrow">
              KIEN / The Collection
            </p>

            <h2>Discover KIEN</h2>

            <p className="kien-showcase-subtitle">
              Performance essentials. Everyday utility.
            </p>
          </div>

          <Link to="/new" className="kien-showcase-view-all">
            Explore All Products <span>↗</span>
          </Link>
        </div>

        {/* Filter and sorting toolbar */}
        <div className="kien-showcase-toolbar">

          <div className="kien-showcase-filters">
            <SlidersHorizontal size={17} strokeWidth={1.5} />

            {([
              ['all', 'All Products'],
              ['sport', 'Sports'],
              ['lifestyle', 'Lifestyle'],
            ] as const).map(([value, label]) => (
              <button
                key={value}
                type="button"
                onClick={() => setCategory(value)}
                className={`kien-showcase-filter ${
                  category === value ? 'active' : ''
                }`}
                aria-pressed={category === value}
              >
                {label}
              </button>
            ))}

            <span className="kien-showcase-count">
              {visibleProducts.length} Products
            </span>
          </div>

          <label className="kien-showcase-sort">
            <span>Sort by:</span>

            <select
              value={sort}
              onChange={e => setSort(e.target.value as SortOption)}
            >
              <option value="featured">Featured</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="name">Name</option>
            </select>

            <ChevronDown size={15} />
          </label>
        </div>

        {/* Product grid */}
        {loading ? (
          <div className="kien-showcase-grid">
            {Array.from({ length: 5 }).map((_, index) => (
              <div
                key={index}
                className="kien-showcase-skeleton"
              />
            ))}
          </div>
        ) : error ? (
          <p className="kien-showcase-message">
            Products are unavailable right now. Please try again shortly.
          </p>
        ) : visibleProducts.length === 0 ? (
          <p className="kien-showcase-message">
            No products found in this collection.
          </p>
        ) : (
          <div className="kien-showcase-grid">
            {visibleProducts.map(product => (
              <ProductCard
                key={product.id}
                product={product}
                theme="champagne"
              />
            ))}
          </div>
        )}

      </div>
    </section>
  );
}