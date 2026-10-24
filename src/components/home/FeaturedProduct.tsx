import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import type { Product } from '../../types';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../ui/ProductImage';
import { formatINR } from '../../utils/format';

interface FeaturedProductProps {
  product?: Product | null;
  loading?: boolean;
}

/**
 * Featured product (the KIEN Essential Sports Backpack when it is the
 * featured item). All pricing, colours and specs come from the API record;
 * the cart add resolves a real purchasable variant server-side.
 */
export function FeaturedProduct({ product, loading }: FeaturedProductProps) {
  const { addItem } = useCart();
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState(false);

  if (loading) {
    return (
      <section className="bg-kien-black py-14 lg:py-20" aria-label="Loading featured product">
        <div className="kien-container grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
          <div className="aspect-[4/5] bg-kien-graphite animate-pulse" />
          <div className="space-y-4 pt-4">
            <div className="h-3 w-24 bg-kien-graphite animate-pulse" />
            <div className="h-10 w-3/4 bg-kien-graphite animate-pulse" />
            <div className="h-6 w-32 bg-kien-graphite animate-pulse" />
            <div className="h-20 w-full bg-kien-graphite animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  if (!product) return null;

  const variant = product.variants?.find(v => v.availableQty > 0) ?? product.variants?.[0];
  const gallery = product.images.slice(0, 4);
  const activeSrc = gallery[activeImage] ?? product.images[0];

  const specs = [
    product.capacity ? { label: 'Capacity', value: product.capacity } : null,
    product.weight ? { label: 'Weight', value: product.weight } : null,
    product.dimensions ? { label: 'Dimensions', value: product.dimensions } : null,
    product.materials.length > 0 ? { label: 'Materials', value: product.materials.join(', ') } : null,
  ].filter((s): s is { label: string; value: string } => s !== null);

  const handleAdd = async () => {
    if (!variant) return;
    setAdding(true);
    try {
      await addItem(product, variant.colorName, variant.size ?? undefined);
    } catch {
      // Cart context surfaces a user-safe error; nothing to add here.
    } finally {
      setAdding(false);
    }
  };

  return (
    <section className="bg-kien-black py-14 lg:py-20">
      <div className="kien-container">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16 items-start">
          {/* Gallery */}
          <div>
            <div className="relative aspect-[4/5] bg-kien-graphite overflow-hidden border border-white/10">
              {activeSrc ? (
                <ProductImage src={activeSrc} alt={product.name} className="w-full h-full object-cover" />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white/30 text-xs uppercase tracking-widest">
                  Image coming soon
                </div>
              )}
              {product.isNewArrival && (
                <span className="absolute top-4 left-4 px-3 py-1 bg-kien-royal text-white text-[10px] font-bold uppercase tracking-widest">
                  New Arrival
                </span>
              )}
            </div>
            {gallery.length > 1 && (
              <div className="mt-3 grid grid-cols-4 gap-3">
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    onClick={() => setActiveImage(i)}
                    aria-label={`View image ${i + 1} of ${product.name}`}
                    className={`aspect-square bg-kien-graphite overflow-hidden border transition-colors ${
                      i === activeImage ? 'border-kien-royal' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ProductImage src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Product information */}
          <div className="lg:pt-4">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-kien-royal">
              {product.collection || (product.category === 'sport' ? 'KIEN Sport' : 'KIEN Lifestyle')}
            </p>
            <h2 className="mt-2 font-display text-3xl md:text-4xl font-bold uppercase tracking-tight text-white">
              {product.name}
            </h2>

            <div className="mt-4 flex items-baseline gap-3">
              <span className="text-2xl font-bold text-white">{formatINR(product.price)}</span>
              {product.compareAtPrice ? (
                <span className="text-base text-white/40 line-through">{formatINR(product.compareAtPrice)}</span>
              ) : null}
            </div>

            <p className="mt-5 text-sm text-white/60 leading-relaxed">{product.shortDescription}</p>

            {product.colors.length > 0 && (
              <div className="mt-6">
                <p className="text-[10px] uppercase tracking-widest text-white/40">Colours</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {product.colors.map(c => (
                    <span
                      key={c.name}
                      title={c.name}
                      className="w-5 h-5 rounded-full border border-white/30"
                      style={{ backgroundColor: c.hex }}
                    />
                  ))}
                </div>
              </div>
            )}

            {specs.length > 0 && (
              <dl className="mt-6 border-t border-white/10 divide-y divide-white/10">
                {specs.map(s => (
                  <div key={s.label} className="flex justify-between gap-6 py-2.5">
                    <dt className="text-xs uppercase tracking-wider text-white/40">{s.label}</dt>
                    <dd className="text-sm text-white/80 text-right">{s.value}</dd>
                  </div>
                ))}
              </dl>
            )}

            <div className="mt-8 flex flex-col sm:flex-row gap-4">
              <Link to={`/products/${product.slug}`} className="kien-btn-outline-light flex-1">
                View Product
              </Link>
              <button
                type="button"
                onClick={handleAdd}
                disabled={!variant || adding}
                className="kien-btn-royal flex-1 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ShoppingBag className="w-4 h-4 mr-2" aria-hidden />
                {variant ? 'Add to Cart' : 'Out of Stock'}
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
