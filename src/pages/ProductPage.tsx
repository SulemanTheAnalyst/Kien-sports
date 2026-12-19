import React, { useState } from 'react';
import './CommercePages.css';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ChevronLeft, ChevronRight, Minus, Plus, Truck, RotateCcw, Shield, Star } from 'lucide-react';
import { useProduct, useProducts, useAsync } from '../hooks/useApi';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';
import { kienApi, ApiError } from '../services/api';
import { Button } from '../components/ui/Button';
import { ProductCard } from '../components/ui/ProductCard';
import { LoadingState, ErrorState } from '../components/ui/StateViews';

function ProductReviews({ productId }: { productId: string }) {
  const { data, loading, error, reload } = useAsync(
    signal => kienApi.products.reviews(productId, signal),
    [productId]
  );
  const { user } = useAuth();
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitMessage, setSubmitMessage] = useState<string | null>(null);

  const submitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setSubmitMessage(null);
    try {
      await kienApi.products.addReview(productId, {
        rating,
        ...(title.trim() ? { title: title.trim() } : {}),
        body: body.trim(),
      });
      setBody('');
      setTitle('');
      setSubmitMessage('Thank you. Your review has been submitted for moderation.');
      reload();
    } catch (err) {
      setSubmitMessage(
        err instanceof ApiError ? err.message : 'Could not submit your review. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <section className="kien-section bg-white border-t border-kien-light-grey">
        <div className="kien-container">
          <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Reviews</h2>
          <p className="text-sm text-kien-grey">Loading reviews…</p>
        </div>
      </section>
    );
  }

  if (error) {
    return (
      <section className="kien-section bg-white border-t border-kien-light-grey">
        <div className="kien-container">
          <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Reviews</h2>
          <p className="text-sm text-kien-grey">Reviews are unavailable right now.</p>
        </div>
      </section>
    );
  }

  const reviews = data?.reviews ?? [];
  const average = data?.averageRating ?? 0;
  const count = data?.count ?? 0;

  return (
    <section className="kien-section bg-white border-t border-kien-light-grey">
      <div className="kien-container">
        <h2 className="text-xl font-bold uppercase tracking-tight mb-6">Reviews</h2>

        {count > 0 ? (
          <div className="mb-10">
            <div className="flex items-center gap-3 mb-6">
              <div className="flex">
                {[1, 2, 3, 4, 5].map(i => (
                  <Star
                    key={i}
                    className={`w-4 h-4 ${i <= Math.round(average) ? 'text-kien-black fill-kien-black' : 'text-kien-light-grey'}`}
                  />
                ))}
              </div>
              <span className="text-sm font-bold">{average.toFixed(1)}</span>
              <span className="text-sm text-kien-grey">({count} {count === 1 ? 'review' : 'reviews'})</span>
            </div>
            <div className="space-y-6">
              {reviews.map(review => (
                <div key={review.id} className="border border-kien-light-grey p-5">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="flex">
                      {[1, 2, 3, 4, 5].map(i => (
                        <Star
                          key={i}
                          className={`w-3 h-3 ${i <= review.rating ? 'text-kien-black fill-kien-black' : 'text-kien-light-grey'}`}
                        />
                      ))}
                    </div>
                    {review.isVerifiedPurchase && (
                      <span className="text-[10px] font-bold uppercase tracking-widest text-kien-grey">Verified Purchase</span>
                    )}
                  </div>
                  {review.title && <h4 className="text-sm font-bold mb-1">{review.title}</h4>}
                  <p className="text-sm text-kien-grey leading-relaxed">{review.body}</p>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-kien-grey mb-10">No reviews yet. Be the first to review this product.</p>
        )}

        {user ? (
          <form onSubmit={submitReview} className="border border-kien-light-grey p-6 max-w-xl space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider">Write a Review</h3>
            <div className="flex items-center gap-2">
              {[1, 2, 3, 4, 5].map(i => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setRating(i)}
                  aria-label={`${i} star${i > 1 ? 's' : ''}`}
                >
                  <Star className={`w-5 h-5 ${i <= rating ? 'text-kien-black fill-kien-black' : 'text-kien-light-grey'}`} />
                </button>
              ))}
            </div>
            <input
              type="text"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Title (optional)"
              className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none"
              maxLength={120}
            />
            <textarea
              value={body}
              onChange={e => setBody(e.target.value)}
              rows={4}
              placeholder="Share your experience with this product"
              className="w-full px-4 py-3 border border-kien-light-grey text-sm focus:border-kien-black focus:outline-none resize-none"
              required
              minLength={3}
              maxLength={2000}
            />
            {submitMessage && <p className="text-xs text-kien-grey">{submitMessage}</p>}
            <Button type="submit" variant="primary" disabled={submitting || body.trim().length < 3}>
              {submitting ? 'Submitting…' : 'Submit Review'}
            </Button>
          </form>
        ) : (
          <p className="text-sm text-kien-grey">
            <Link to="/account" className="underline hover:text-kien-black transition-colors">Sign in</Link> to write a review.
          </p>
        )}
      </div>
    </section>
  );
}

interface GalleryItem {
  type: 'IMAGE' | 'VIDEO';
  url: string;
  alt?: string;
}

// Branded fallback for media that fails to load (never a broken-image icon).
function MediaUnavailable({ label }: { label: string }) {
  return (
    <div className="w-full h-full flex flex-col items-center justify-center bg-kien-stone">
      <span className="text-xs font-bold uppercase tracking-[0.3em] text-kien-grey">KIEN</span>
      <span className="text-[10px] text-kien-grey mt-1">{label}</span>
    </div>
  );
}

// Unified product gallery: photos and videos in ONE viewer with left/right
// arrows, thumbnails and keyboard navigation. Product photographs use
// object-contain so the entire product stays visible (never cropped);
// thumbnails are square crops, which is the intended place for cover.
function ProductGallery({ media, productName }: { media: GalleryItem[]; productName: string }) {
  const [selected, setSelected] = useState(0);
  const [broken, setBroken] = useState<Record<string, boolean>>({});
  const clamped = Math.min(selected, Math.max(0, media.length - 1));
  const active = media[clamped];

  // Arrow-key navigation between items (ignored while typing in a field).
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') setSelected(i => Math.max(0, Math.min(i, media.length - 1) - 1));
      if (e.key === 'ArrowRight') setSelected(i => Math.min(i + 1, media.length - 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [media.length]);

  if (media.length === 0) {
    return (
      <div className="aspect-[4/5] bg-kien-stone">
        <MediaUnavailable label="Image coming soon" />
      </div>
    );
  }

  const markBroken = (url: string) => setBroken(prev => ({ ...prev, [url]: true }));

  return (
    <div>
      <div className="relative aspect-[4/5] bg-kien-stone overflow-hidden">
        {active.type === 'IMAGE' ? (
          broken[active.url] ? (
            <MediaUnavailable label="Image unavailable" />
          ) : (
            <img
              src={active.url}
              alt={active.alt ?? productName}
              onError={() => markBroken(active.url)}
              className="w-full h-full object-contain"
            />
          )
        ) : broken[active.url] ? (
          <MediaUnavailable label="Video unavailable" />
        ) : (
          // key remounts the element per item, so the previous video stops
          // playing as soon as the gallery moves on. No autoplay, no sound.
          <video
            key={active.url}
            src={active.url}
            controls
            preload="metadata"
            playsInline
            aria-label={active.alt ?? `${productName} video`}
            onError={() => markBroken(active.url)}
            className="w-full h-full object-contain bg-black"
          />
        )}

        {media.length > 1 && (
          <>
            <button
              onClick={() => setSelected(Math.max(0, clamped - 1))}
              disabled={clamped === 0}
              aria-label="Previous media"
              className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/90 hover:bg-white transition-colors disabled:opacity-0 disabled:cursor-default"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              onClick={() => setSelected(Math.min(media.length - 1, clamped + 1))}
              disabled={clamped === media.length - 1}
              aria-label="Next media"
              className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 flex items-center justify-center bg-white/90 hover:bg-white transition-colors disabled:opacity-0 disabled:cursor-default"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>

      {media.length > 1 && (
        <div className="grid grid-cols-5 gap-2 mt-2">
          {media.map((item, index) => (
            <button
              key={item.url}
              onClick={() => setSelected(index)}
              aria-label={item.type === 'VIDEO' ? 'Play product video' : `View image ${index + 1}`}
              className={`relative aspect-square bg-kien-stone overflow-hidden border-2 transition-colors ${
                clamped === index ? 'border-kien-black' : 'border-transparent'
              }`}
            >
              {item.type === 'IMAGE' ? (
                <img src={item.url} alt={`${productName} view ${index + 1}`} className="w-full h-full object-cover" />
              ) : (
                <>
                  <video src={item.url} preload="metadata" muted playsInline className="w-full h-full object-cover" />
                  <span className="absolute bottom-1 right-1 text-[9px] font-bold uppercase tracking-wider bg-kien-black text-white px-1.5 py-0.5">
                    Video
                  </span>
                </>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// Public offers that apply to this product (backend-filtered; nothing is
// shown for excluded or unavailable coupons).
function ProductOffers({ productId }: { productId: string }) {
  const { data } = useAsync(
    signal => kienApi.coupons.list({ productId, limit: 3 }, signal),
    [productId]
  );
  const offers = Array.isArray(data) ? data : [];
  if (offers.length === 0) return null;
  return (
    <div className="mt-5 space-y-2">
      {offers.map(c => (
        <div key={c.code} className="flex items-center justify-between gap-3 border border-kien-light-grey px-4 py-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider">{c.promoHeadline ?? c.description}</p>
            <p className="text-[11px] text-kien-grey mt-0.5">
              Code <span className="font-bold text-kien-black">{c.code}</span>
              {c.minimumOrderRupees ? <> · Min order ₹{c.minimumOrderRupees}</> : null}
              {c.maximumDiscountRupees ? <> · Up to ₹{c.maximumDiscountRupees} off</> : null}
            </p>
          </div>
          <button
            type="button"
            className="shrink-0 text-[10px] font-bold uppercase tracking-widest border border-kien-black px-3 py-1.5 hover:bg-kien-black hover:text-white transition-colors"
            onClick={() => {
              if (navigator.clipboard) void navigator.clipboard.writeText(c.code);
            }}
          >
            Copy
          </button>
        </div>
      ))}
    </div>
  );
}

export function ProductPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const { data: product, loading, error, reload } = useProduct(slug);
  const { addItem } = useCart();
  const [selectedColor, setSelectedColor] = useState(0);
  const [selectedSize, setSelectedSize] = useState<string | null>(null);
  const [quantity, setQuantity] = useState(1);
  const [expandedSection, setExpandedSection] = useState<string | null>('features');
  const [addError, setAddError] = useState<string | null>(null);
  const [adding, setAdding] = useState(false);

  // Related products from the same world, live from the API.
  const { data: related } = useProducts(
    product ? { category: product.category, limit: 4 } : { limit: 1 },
  );

  // Variants for the selected color (may or may not be sized). Computed before
  // the early returns below because the quantity-clamp effect depends on
  // maxQty, and hooks must run before any conditional return.
  const colorVariants = (product?.variants ?? []).filter(
    v => v.colorName === product?.colors[selectedColor]?.name
  );
  const sizedVariants = colorVariants.filter(v => v.size);
  const activeVariant =
    (selectedSize ? colorVariants.find(v => v.size === selectedSize) : undefined) ??
    colorVariants.find(v => !v.size && v.availableQty > 0) ??
    colorVariants.find(v => v.availableQty > 0) ??
    colorVariants[0];
  const maxQty = activeVariant?.availableQty ?? 0;

  // Keep the requested quantity within the server-reported stock for the
  // selected variant.
  React.useEffect(() => {
    setQuantity(q => (maxQty > 0 && q > maxQty ? maxQty : q));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeVariant?.id, maxQty]);

  React.useEffect(() => {
    setSelectedColor(0);
    setSelectedSize(null);
    setQuantity(1);
  }, [slug]);


  if (loading) {
    return <LoadingState label="Loading Product" />;
  }

  if (error || !product) {
    return (
      <ErrorState
        message={error ?? 'This product could not be found.'}
        onRetry={reload}
      />
    );
  }

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const colorImages = product.colors[selectedColor]?.images?.length
    ? product.colors[selectedColor].images
    : product.images;

  // Unified gallery: product photographs for the selected colour, followed by
  // the product's videos - all driven by the stored product media data, so any
  // product (not one hardcoded backpack) gets the same behaviour.
  const galleryMedia: GalleryItem[] = [
    ...colorImages.map(url => ({ type: 'IMAGE' as const, url })),
    ...(product.videos ?? []).map(v => ({ type: 'VIDEO' as const, url: v.url, alt: v.alt })),
  ];

  // The backend charges the resolved VARIANT price (variant.pricePaise ??
  // product.pricePaise). The PDP must display the same price the cart and
  // checkout will charge, so the two can never disagree.
  const displayPrice = activeVariant?.price ?? product.price;

  const available = Boolean(activeVariant && activeVariant.availableQty > 0);

  const relatedProducts = (related?.data ?? []).filter(p => p.id !== product.id).slice(0, 3);

  const handleAddToBag = async (thenCheckout = false) => {
    setAddError(null);
    if (!product.colors[selectedColor]) return;
    setAdding(true);
    try {
      await addItem(product, product.colors[selectedColor].name, selectedSize ?? undefined, quantity);
      if (thenCheckout) navigate('/checkout');
    } catch (err) {
      setAddError(
        err instanceof ApiError ? err.message : 'Could not add this item. Please try again.'
      );
    } finally {
      setAdding(false);
    }
  };

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <main className="product-detail-page kien-commerce-product">
      <div className="kien-container py-4">
        <nav className="flex items-center gap-2 text-xs text-kien-grey">
          <Link to="/" className="hover:text-kien-black transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3" />
          <Link to={`/${product.category}`} className="hover:text-kien-black transition-colors capitalize">
            {product.category}
          </Link>
          <ChevronRight className="w-3 h-3" />
          <span className="text-kien-black font-medium">{product.name}</span>
        </nav>
      </div>

      <section className="kien-container pb-16 md:pb-24">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-16">
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.5 }}
          >
            <div className="sticky top-24">
              <ProductGallery media={galleryMedia} productName={product.name} />
            </div>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.2 }}
            className="lg:py-4"
          >
            <p className="text-[11px] font-bold uppercase tracking-[0.25em] text-kien-grey mb-2">
              {product.collection}
            </p>
            <h1 className="text-2xl md:text-3xl font-bold">{product.name}</h1>

            <div className="mt-4 flex items-center gap-3">
              <span className="text-2xl font-bold">{formatPrice(displayPrice)}</span>
              {product.compareAtPrice && (
                <span className="text-lg text-kien-grey line-through">{formatPrice(product.compareAtPrice)}</span>
              )}
            </div>

            {!available && (
              <p className="mt-3 text-xs font-bold uppercase tracking-wider text-kien-grey">Out of Stock</p>
            )}

            <p className="mt-5 text-sm text-kien-grey leading-relaxed">
              {product.description}
            </p>

            <ProductOffers productId={product.id} />

            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-wider mb-3">
                Color: {product.colors[selectedColor]?.name}
              </p>
              <div className="flex gap-3">
                {product.colors.map((color, index) => (
                  <button
                    key={color.name}
                    onClick={() => { setSelectedColor(index); setSelectedSize(null); }}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      selectedColor === index ? 'border-kien-black scale-110' : 'border-kien-light-grey'
                    }`}
                    style={{ backgroundColor: color.hex }}
                    title={color.name}
                  />
                ))}
              </div>
            </div>

            {sizedVariants.length > 0 && (
              <div className="mt-8">
                <p className="text-xs font-bold uppercase tracking-wider mb-3">Size</p>
                <div className="flex gap-2">
                  {sizedVariants.map(v => (
                    <button
                      key={v.id}
                      onClick={() => setSelectedSize(v.size)}
                      disabled={v.availableQty <= 0}
                      className={`px-4 py-2 border text-xs font-semibold transition-colors ${
                        selectedSize === v.size
                          ? 'border-kien-black bg-kien-black text-white'
                          : 'border-kien-light-grey text-kien-black hover:border-kien-black'
                      } ${v.availableQty <= 0 ? 'opacity-40 cursor-not-allowed' : ''}`}
                      title={v.availableQty <= 0 ? 'Out of stock' : v.size ?? ''}
                    >
                      {v.size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-wider mb-3">Quantity</p>
              <div className="inline-flex items-center border border-kien-light-grey">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="p-3 hover:bg-kien-stone transition-colors"
                  aria-label="Decrease quantity"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="px-6 text-sm font-semibold">{quantity}</span>
                <button
                  onClick={() => setQuantity(Math.min(quantity + 1, maxQty > 0 ? maxQty : quantity + 1))}
                  className="p-3 hover:bg-kien-stone transition-colors"
                  aria-label="Increase quantity"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>
              {maxQty > 0 && maxQty <= 5 && (
                <p className="mt-2 text-xs text-kien-grey">Only {maxQty} left in stock.</p>
              )}
            </div>

            {addError && <p className="mt-4 text-xs text-kien-black bg-kien-stone px-4 py-3">{addError}</p>}

            <div className="mt-8 space-y-3">
              <Button
                variant="primary"
                className="w-full"
                size="lg"
                disabled={!available || adding}
                onClick={() => handleAddToBag(false)}
              >
                {adding ? 'Adding…' : available ? `Add to Bag — ${formatPrice(displayPrice * quantity)}` : 'Out of Stock'}
              </Button>
              <Button
                variant="secondary"
                className="w-full"
                size="lg"
                disabled={!available || adding}
                onClick={() => handleAddToBag(true)}
              >
                Buy Now
              </Button>
            </div>

            <div className="mt-8 grid grid-cols-3 gap-4">
              <div className="text-center p-3 border border-kien-light-grey">
                <Truck className="w-4 h-4 mx-auto mb-1.5" strokeWidth={1.5} />
                <p className="text-[10px] font-medium uppercase tracking-wider">
                  Free Shipping on Prepaid
                </p>
              </div>
              <div className="text-center p-3 border border-kien-light-grey">
                <RotateCcw className="w-4 h-4 mx-auto mb-1.5" strokeWidth={1.5} />
                <p className="text-[10px] font-medium uppercase tracking-wider">7-Day Returns</p>
              </div>
              <div className="text-center p-3 border border-kien-light-grey">
                <Shield className="w-4 h-4 mx-auto mb-1.5" strokeWidth={1.5} />
                <p className="text-[10px] font-medium uppercase tracking-wider">Product Support</p>
              </div>
            </div>

            <div className="mt-10 border-t border-kien-light-grey divide-y divide-kien-light-grey">
              <div>
                <button
                  onClick={() => toggleSection('features')}
                  className="flex items-center justify-between w-full py-5 text-left"
                >
                  <span className="text-sm font-bold uppercase tracking-wider">Features</span>
                  <Plus className={`w-4 h-4 transition-transform ${expandedSection === 'features' ? 'rotate-45' : ''}`} />
                </button>
                {expandedSection === 'features' && (
                  <div className="pb-5 space-y-4">
                    {product.features.map(feature => (
                      <div key={feature.title}>
                        <h4 className="text-sm font-semibold">{feature.title}</h4>
                        <p className="text-sm text-kien-grey mt-0.5">{feature.description}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleSection('materials')}
                  className="flex items-center justify-between w-full py-5 text-left"
                >
                  <span className="text-sm font-bold uppercase tracking-wider">Materials</span>
                  <Plus className={`w-4 h-4 transition-transform ${expandedSection === 'materials' ? 'rotate-45' : ''}`} />
                </button>
                {expandedSection === 'materials' && (
                  <div className="pb-5">
                    <ul className="space-y-2">
                      {product.materials.map(material => (
                        <li key={material} className="text-sm text-kien-grey">{material}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleSection('specs')}
                  className="flex items-center justify-between w-full py-5 text-left"
                >
                  <span className="text-sm font-bold uppercase tracking-wider">Specifications</span>
                  <Plus className={`w-4 h-4 transition-transform ${expandedSection === 'specs' ? 'rotate-45' : ''}`} />
                </button>
                {expandedSection === 'specs' && (
                  <div className="pb-5 space-y-2">
                    {product.dimensions && (
                      <div className="flex justify-between text-sm">
                        <span className="text-kien-grey">Dimensions</span>
                        <span className="font-medium">{product.dimensions}</span>
                      </div>
                    )}
                    {product.weight && (
                      <div className="flex justify-between text-sm">
                        <span className="text-kien-grey">Weight</span>
                        <span className="font-medium">{product.weight}</span>
                      </div>
                    )}
                    {product.capacity && (
                      <div className="flex justify-between text-sm">
                        <span className="text-kien-grey">Capacity</span>
                        <span className="font-medium">{product.capacity}</span>
                      </div>
                    )}
                    {product.sku && (
                      <div className="flex justify-between text-sm">
                        <span className="text-kien-grey">SKU</span>
                        <span className="font-medium">{product.sku}</span>
                      </div>
                    )}
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleSection('shipping')}
                  className="flex items-center justify-between w-full py-5 text-left"
                >
                  <span className="text-sm font-bold uppercase tracking-wider">Shipping & Returns</span>
                  <Plus className={`w-4 h-4 transition-transform ${expandedSection === 'shipping' ? 'rotate-45' : ''}`} />
                </button>
                {expandedSection === 'shipping' && (
                  <div className="pb-5 space-y-3 text-sm text-kien-grey">
                    <p>Shipping is free on prepaid orders.</p>
                    <p>For Cash on Delivery, a ₹100 COD charge is added to the order total. A ₹200 advance is paid online at checkout, and the remaining balance is paid to the delivery agent.</p>
                    <p>Return requests must be raised within 7 days of delivery. Products must meet the return eligibility conditions.</p>
                  </div>
                )}
              </div>

              <div>
                <button
                  onClick={() => toggleSection('care')}
                  className="flex items-center justify-between w-full py-5 text-left"
                >
                  <span className="text-sm font-bold uppercase tracking-wider">Product Care</span>
                  <Plus className={`w-4 h-4 transition-transform ${expandedSection === 'care' ? 'rotate-45' : ''}`} />
                </button>
                {expandedSection === 'care' && (
                  <div className="pb-5 space-y-2 text-sm text-kien-grey">
                    <p>Spot clean with a damp cloth for everyday marks.</p>
                    <p>Air dry away from direct heat or sunlight.</p>
                    <p>Store in a cool, dry place when not in use.</p>
                    <p>Avoid overloading beyond recommended capacity.</p>
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        </div>
      </section>

      <ProductReviews productId={product.id} />

      {relatedProducts.length > 0 && (
        <section className="kien-section bg-kien-stone border-t border-kien-light-grey">
          <div className="kien-container">
            <h2 className="text-xl font-bold uppercase tracking-tight mb-8">You May Also Like</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {relatedProducts.map(p => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
