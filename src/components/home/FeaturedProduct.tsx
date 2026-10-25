import { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ShoppingBag,
  Zap,
  Banknote,
  RefreshCcw,
  Lock,
  ArrowRight,
} from 'lucide-react';
import type { Product, ProductVariant } from '../../types';
import { useCart } from '../../context/CartContext';
import { ProductImage } from '../ui/ProductImage';
import { formatINR } from '../../utils/format';

interface FeaturedProductProps {
  product?: Product | null;
  loading?: boolean;
  error?: string | null;
}

/**
 * Featured product showcase. Every price, colour, feature and image comes
 * from the live API record; the cart add resolves a real purchasable
 * variant server-side. Quick Buy reuses the existing checkout route —
 * it adds to the server cart first and only navigates on success.
 */

/** Mirrors CartContext.resolveVariant for size-less products. */
function purchasableVariant(product: Product, colorName: string): ProductVariant | undefined {
  const variants = product.variants ?? [];
  return (
    variants.find(v => v.colorName === colorName && !v.size && v.availableQty > 0) ??
    variants.find(v => v.colorName === colorName && v.availableQty > 0) ??
    variants.find(v => v.colorName === colorName)
  );
}

export function FeaturedProduct({ product, loading, error }: FeaturedProductProps) {
  const { addItem } = useCart();
  const navigate = useNavigate();
  const [colorChoice, setColorChoice] = useState<string | null>(null);
  const [activeImage, setActiveImage] = useState(0);
  const [adding, setAdding] = useState<'cart' | 'buy' | null>(null);

  const colors = product?.colors ?? [];
  const hasVariants = (product?.variants?.length ?? 0) > 0;

  // Default to the first colour that actually has a purchasable variant.
  const selectedColorName = useMemo(() => {
    if (colors.length === 0) return null;
    if (colorChoice) return colorChoice;
    return (
      colors.find(c => {
        const v = purchasableVariant(product!, c.name);
        return v && v.availableQty > 0;
      })?.name ?? colors[0].name
    );
  }, [colors, colorChoice, product]);

  const gallery = useMemo(() => {
    if (!product) return [];

    const selectedColor = product.colors.find(
      color => color.name === selectedColorName
    );

    const images =
      selectedColor?.images?.length
        ? selectedColor.images
        : product.images;

    return images.slice(0, 6);
  }, [product, selectedColorName]);

  const safeIndex = Math.min(
    activeImage,
    Math.max(gallery.length - 1, 0)
  );

  const activeSrc = gallery[safeIndex] ?? product?.images[0];

  const variant = selectedColorName && product ? purchasableVariant(product, selectedColorName) : undefined;
  const purchasable = hasVariants ? Boolean(variant && variant.availableQty > 0) : Boolean(product?.inStock);

  if (loading) {
    return (
      <section className="bg-kien-night py-14 lg:py-24" aria-label="Loading featured product">
        <div className="kien-container grid grid-cols-1 lg:grid-cols-[58fr_42fr] gap-10 lg:gap-12 xl:gap-16">
          <div>
            <div className="aspect-[4/5] lg:aspect-[5/4] bg-kien-panel animate-pulse" />
            <div className="mt-3 flex gap-3">
              {[0, 1, 2, 3].map(i => (
                <div key={i} className="w-20 h-20 sm:w-24 sm:h-24 bg-kien-panel animate-pulse" />
              ))}
            </div>
          </div>
          <div className="space-y-4 pt-2">
            <div className="h-3 w-24 bg-kien-panel animate-pulse" />
            <div className="h-10 w-3/4 bg-kien-panel animate-pulse" />
            <div className="h-6 w-32 bg-kien-panel animate-pulse" />
            <div className="h-16 w-full bg-kien-panel animate-pulse" />
            <div className="h-12 w-full bg-kien-panel animate-pulse" />
          </div>
        </div>
      </section>
    );
  }

  if (!product) {
    if (error) {
      return (
        <section className="bg-kien-night py-10" aria-label="Featured product unavailable">
          <div className="kien-container">
            <p className="text-sm text-white/50">
              Featured product is unavailable right now.{' '}
              <Link to="/sport" className="text-kien-royal underline underline-offset-4 hover:text-white">
                Browse the collection
              </Link>
            </p>
          </div>
        </section>
      );
    }
    return null;
  }

  const discountPct =
    product.compareAtPrice && product.compareAtPrice > product.price
      ? Math.round(((product.compareAtPrice - product.price) / product.compareAtPrice) * 100)
      : 0;

  const features = product.features.slice(0, 4);

  const handleAdd = async (mode: 'cart' | 'buy') => {
    if (!purchasable || adding) return;
    setAdding(mode);
    try {
      await addItem(product, selectedColorName ?? '', undefined, 1);
      if (mode === 'buy') navigate('/checkout');
    } catch {
      // CartContext surfaces a user-safe error; the drawer shows it.
    } finally {
      setAdding(null);
    }
  };

  return (
    <section
      className="bg-kien-night py-14 lg:py-24 border-t border-white/5"
      aria-label={`Featured product: ${product.name}`}
    >
      <div className="kien-container">
        <div className="grid grid-cols-1 lg:grid-cols-[58fr_42fr] gap-10 lg:gap-12 xl:gap-16 items-start">
          {/* ---- Gallery (58%) ---- */}
          <div className="min-w-0">
            <div className="relative aspect-[4/5] lg:aspect-[5/4] bg-kien-panel overflow-hidden border border-white/10">
              {activeSrc ? (
                <ProductImage
                  src={activeSrc}
                  alt={`${product.name}${selectedColorName ? ` — ${selectedColorName}` : ''}, image ${safeIndex + 1} of ${gallery.length}`}
                  className="w-full h-full object-contain"
                  loading="eager"
                />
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
              {discountPct > 0 && (
                <span className="absolute top-4 right-4 px-3 py-1 bg-white text-kien-black text-[10px] font-bold uppercase tracking-widest">
                  {discountPct}% Off
                </span>
              )}
            </div>

            {gallery.length > 1 && (
              <div
                className="mt-3 flex gap-3 overflow-x-auto pb-1"
                role="group"
                aria-label={`${product.name} image gallery`}
              >
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    type="button"
                    onClick={() => setActiveImage(i)}
                    aria-pressed={i === safeIndex}
                    aria-label={`View image ${i + 1} of ${product.name}`}
                    className={`shrink-0 w-20 h-20 sm:w-24 sm:h-24 bg-kien-panel overflow-hidden border transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kien-royal ${
                      i === safeIndex ? 'border-kien-royal' : 'border-white/10 hover:border-white/30'
                    }`}
                  >
                    <ProductImage src={img} alt="" className="w-full h-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ---- Product information (42%) ---- */}
          <div className="min-w-0 lg:pt-2">
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-kien-royal">
              {product.collection || (product.category === 'sport' ? 'KIEN Sport' : 'KIEN Lifestyle')}
            </p>
            <h2 className="mt-2 font-display text-3xl md:text-4xl lg:text-5xl font-bold uppercase tracking-tight text-white leading-[0.95]">
              {product.name}
            </h2>

            <div className="mt-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span className="text-2xl md:text-3xl font-bold text-white">{formatINR(product.price)}</span>
              {product.compareAtPrice && product.compareAtPrice > product.price ? (
                <>
                  <span className="text-base text-white/40 line-through">
                    {formatINR(product.compareAtPrice)}
                  </span>
                  <span className="text-xs font-bold uppercase tracking-wider text-kien-royal">
                    Save {discountPct}%
                  </span>
                </>
              ) : null}
            </div>

            <p className="mt-4 text-sm text-white/60 leading-relaxed">{product.shortDescription}</p>

            {colors.length > 0 && (
              <div className="mt-6">
                <p className="text-[10px] uppercase tracking-widest text-white/40">
                  Colour{selectedColorName ? `: ${selectedColorName}` : ''}
                </p>
                <div className="mt-2.5 flex flex-wrap gap-3" role="group" aria-label="Choose a colour">
                  {colors.map(c => {
                    const isSelected = c.name === selectedColorName;
                    const cVariant = purchasableVariant(product, c.name);
                    const cAvailable = hasVariants ? Boolean(cVariant && cVariant.availableQty > 0) : product.inStock;
                    return (
                      <button
                        key={c.name}
                        type="button"
                        onClick={() => {
                          setColorChoice(c.name);
                          setActiveImage(0);
                        }}
                        aria-pressed={isSelected}
                        aria-label={`${c.name}${cAvailable ? '' : ' (out of stock)'}`}
                        title={`${c.name}${cAvailable ? '' : ' (out of stock)'}`}
                        className={`w-8 h-8 rounded-full border transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kien-royal focus-visible:ring-offset-2 focus-visible:ring-offset-kien-night ${
                          isSelected
                            ? 'border-white ring-2 ring-kien-royal ring-offset-2 ring-offset-kien-night'
                            : 'border-white/30 hover:border-white/60'
                        } ${cAvailable ? '' : ' opacity-40'}`}
                        style={{ backgroundColor: c.hex }}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {features.length > 0 && (
              <div className="mt-6 grid grid-cols-2 gap-3">
                {features.map(f => (
                  <div key={f.title} className="bg-kien-panel border border-white/10 p-4">
                    <Zap className="w-4 h-4 text-kien-royal" strokeWidth={1.5} aria-hidden />
                    <h3 className="mt-2 text-xs font-bold uppercase tracking-wider text-white">{f.title}</h3>
                    {f.description && (
                      <p className="mt-1 text-xs text-white/50 leading-relaxed">{f.description}</p>
                    )}
                  </div>
                ))}
              </div>
            )}

            <p className="sr-only" aria-live="polite">
              {purchasable
                ? 'This product is available to add to your bag.'
                : 'This product is currently out of stock.'}
            </p>

            <div className="mt-8 flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => handleAdd('cart')}
                disabled={!purchasable || adding !== null}
                className="kien-btn-royal flex-1 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-kien-night"
              >
                <ShoppingBag className="w-4 h-4 mr-2" aria-hidden />
                {adding === 'cart' ? 'Adding…' : purchasable ? 'Add to Bag' : 'Out of Stock'}
              </button>
              <button
                type="button"
                onClick={() => handleAdd('buy')}
                disabled={!purchasable || adding !== null}
                className="kien-btn-outline-light flex-1 disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kien-royal focus-visible:ring-offset-2 focus-visible:ring-offset-kien-night"
              >
                Quick Buy
                <ArrowRight className="w-4 h-4 ml-2" aria-hidden />
              </button>
            </div>

            <Link
              to={`/products/${product.slug}`}
              className="mt-4 inline-flex items-center text-xs uppercase tracking-widest text-white/50 hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-kien-royal"
            >
              View full details <ArrowRight className="w-3.5 h-3.5 ml-1.5" aria-hidden />
            </Link>

            {/* Trust strip: only claims the business actually supports (same
                basis as BrandTrust — secure gateways, COD, published policy). */}
            <ul className="mt-6 pt-5 border-t border-white/10 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[11px] text-white/45">
              <li className="flex items-center gap-2">
                <Lock className="w-3.5 h-3.5 text-kien-royal shrink-0" aria-hidden />
                Secure payments
              </li>
              <li className="flex items-center gap-2">
                <Banknote className="w-3.5 h-3.5 text-kien-royal shrink-0" aria-hidden />
                Cash on delivery
              </li>
              <li className="flex items-center gap-2">
                <RefreshCcw className="w-3.5 h-3.5 text-kien-royal shrink-0" aria-hidden />
                Easy returns
              </li>
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
