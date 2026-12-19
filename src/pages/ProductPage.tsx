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

  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.key === 'ArrowLeft') setSelected(i => Math.max(0, i - 1));
      if (e.key === 'ArrowRight') setSelected(i => Math.min(media.length - 1, i + 1));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [media.length]);

  if (!media.length) {
    return <div className="kien-pdp-empty-media"><span>KIEN</span><small>Product images coming soon</small></div>;
  }

  const markBroken = (url: string) => setBroken(prev => ({ ...prev, [url]: true }));
  const renderMedia = (item: GalleryItem, isMain = false) => item.type === 'IMAGE'
    ? broken[item.url]
      ? <div className="kien-pdp-empty-media"><span>KIEN</span><small>Image unavailable</small></div>
      : <img src={item.url} alt={item.alt ?? productName} onError={() => markBroken(item.url)} />
    : broken[item.url]
      ? <div className="kien-pdp-empty-media"><span>KIEN</span><small>Video unavailable</small></div>
      : <video key={item.url} src={item.url} controls preload="metadata" playsInline aria-label={item.alt ?? `${productName} video`} onError={() => markBroken(item.url)} />;

  return (
    <div className="kien-pdp-gallery">
      {media.length > 1 && (
        <div className="kien-pdp-thumbnails" aria-label="Product media">
          {media.map((item, index) => (
            <button key={item.url} type="button" onClick={() => setSelected(index)}
              aria-label={item.type === 'VIDEO' ? 'View product video' : `View product image ${index + 1}`}
              aria-pressed={clamped === index} className={clamped === index ? 'is-active' : ''}>
              {item.type === 'IMAGE' ? <img src={item.url} alt="" /> : <><video src={item.url} muted preload="metadata" playsInline /><span>▶</span></>}
            </button>
          ))}
        </div>
      )}
      <div className="kien-pdp-main-media">
        {renderMedia(active, true)}
        {media.length > 1 && <>
          <button type="button" className="kien-pdp-gallery-arrow is-prev" onClick={() => setSelected(Math.max(0, clamped - 1))} disabled={clamped === 0} aria-label="Previous image"><ChevronLeft size={21} /></button>
          <button type="button" className="kien-pdp-gallery-arrow is-next" onClick={() => setSelected(Math.min(media.length - 1, clamped + 1))} disabled={clamped === media.length - 1} aria-label="Next image"><ChevronRight size={21} /></button>
          <span className="kien-pdp-media-count">{clamped + 1} / {media.length}</span>
        </>}
      </div>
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

  const discount = product.compareAtPrice && product.compareAtPrice > displayPrice
    ? Math.round((1 - displayPrice / product.compareAtPrice) * 100)
    : 0;

  return (
    <main className="product-detail-page kien-commerce-product kien-pdp">
      <div className="kien-pdp-hero">
        <div className="kien-container kien-pdp-breadcrumb">
          <Link to="/">Home</Link><ChevronRight size={13} />
          <Link to={`/${product.category}`} className="capitalize">{product.category}</Link><ChevronRight size={13} />
          <span>{product.name}</span>
        </div>

        <div className="kien-container kien-pdp-main-grid">
          <motion.div className="kien-pdp-gallery-wrap" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45 }}>
            <ProductGallery media={galleryMedia} productName={product.name} />
          </motion.div>

          <motion.div className="kien-pdp-details" initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: .45, delay: .08 }}>
            <p className="kien-pdp-eyebrow">{product.collection || 'KIEN PERFORMANCE'}</p>
            <h1>{product.name}</h1>
            <p className="kien-pdp-description">{product.description}</p>

            <div className="kien-pdp-price-line">
              <strong>{formatPrice(displayPrice)}</strong>
              {product.compareAtPrice && <del>{formatPrice(product.compareAtPrice)}</del>}
              {discount > 0 && <span className="kien-pdp-discount">{discount}% OFF</span>}
            </div>
            <p className="kien-pdp-tax-note">Inclusive of all applicable taxes</p>
            {!available && <p className="kien-pdp-stock is-out">Currently out of stock</p>}
            {available && maxQty <= 5 && <p className="kien-pdp-stock">Only {maxQty} left in stock</p>}

            <ProductOffers productId={product.id} />

            {product.colors.length > 0 && (
              <div className="kien-pdp-option-block">
                <div className="kien-pdp-option-heading"><span>Colour</span><strong>{product.colors[selectedColor]?.name}</strong></div>
                <div className="kien-pdp-colours">
                  {product.colors.map((color, index) => (
                    <button key={color.name} type="button" onClick={() => { setSelectedColor(index); setSelectedSize(null); }}
                      aria-label={`Select ${color.name}`} aria-pressed={selectedColor === index}
                      className={selectedColor === index ? 'is-selected' : ''} style={{ backgroundColor: color.hex }} />
                  ))}
                </div>
              </div>
            )}

            {sizedVariants.length > 0 && (
              <div className="kien-pdp-option-block">
                <div className="kien-pdp-option-heading"><span>Size</span>{selectedSize && <strong>{selectedSize}</strong>}</div>
                <div className="kien-pdp-sizes">
                  {sizedVariants.map(v => (
                    <button key={v.id} type="button" onClick={() => setSelectedSize(v.size)} disabled={v.availableQty <= 0}
                      aria-pressed={selectedSize === v.size} className={selectedSize === v.size ? 'is-selected' : ''}>
                      {v.size}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="kien-pdp-buy-row">
              <div className="kien-pdp-quantity">
                <span>Quantity</span>
                <div>
                  <button type="button" onClick={() => setQuantity(Math.max(1, quantity - 1))} aria-label="Decrease quantity" disabled={quantity <= 1}><Minus size={16} /></button>
                  <strong>{quantity}</strong>
                  <button type="button" onClick={() => setQuantity(Math.min(quantity + 1, maxQty > 0 ? maxQty : quantity + 1))} aria-label="Increase quantity" disabled={maxQty > 0 && quantity >= maxQty}><Plus size={16} /></button>
                </div>
              </div>
              {available && <span className="kien-pdp-stock-indicator"><i /> In stock</span>}
            </div>

            {addError && <p className="kien-pdp-error" role="alert">{addError}</p>}
            <div className="kien-pdp-actions">
              <Button variant="primary" className="w-full" size="lg" disabled={!available || adding} onClick={() => handleAddToBag(false)}>
                {adding ? 'Adding…' : available ? `Add to Bag · ${formatPrice(displayPrice * quantity)}` : 'Out of Stock'}
              </Button>
              <Button variant="secondary" className="w-full" size="lg" disabled={!available || adding} onClick={() => handleAddToBag(true)}>Buy Now</Button>
            </div>

            <div className="kien-pdp-service-grid">
              <div><Truck size={21} /><strong>Free shipping</strong><span>On prepaid orders</span></div>
              <div><RotateCcw size={21} /><strong>₹100 COD charge</strong><span>₹200 advance, balance at delivery</span></div>
              <div><Shield size={21} /><strong>7-day returns</strong><span>Subject to return conditions</span></div>
            </div>
          </motion.div>
        </div>
      </div>

      {product.features.length > 0 && (
        <section className="kien-pdp-feature-band">
          <div className="kien-container">
            <div className="kien-pdp-feature-heading"><p>DESIGNED TO PERFORM</p><h2>Made for the way<br />you move.</h2></div>
            <div className="kien-pdp-feature-list">
              {product.features.slice(0, 4).map((feature, index) => (
                <article key={feature.title}><span>0{index + 1}</span><h3>{feature.title}</h3><p>{feature.description}</p></article>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="kien-pdp-information">
        <div className="kien-container kien-pdp-information-grid">
          <div className="kien-pdp-information-intro"><p>PRODUCT DETAILS</p><h2>Every detail<br />has a purpose.</h2><span>Explore the construction, specifications and care guidance for this product.</span></div>
          <div className="kien-pdp-accordions">
            {[
              { id: 'features', title: 'Features', content: <ul>{product.features.map(feature => <li key={feature.title}>{feature.title}: {feature.description}</li>)}</ul> },
              { id: 'materials', title: 'Materials & Build', content: <ul>{product.materials.map(material => <li key={material}>{material}</li>)}</ul> },
              { id: 'specs', title: 'Specifications', content: <dl>{product.dimensions && <div><dt>Dimensions</dt><dd>{product.dimensions}</dd></div>}{product.weight && <div><dt>Weight</dt><dd>{product.weight}</dd></div>}{product.capacity && <div><dt>Capacity</dt><dd>{product.capacity}</dd></div>}{product.sku && <div><dt>SKU</dt><dd>{product.sku}</dd></div>}</dl> },
              { id: 'shipping', title: 'Shipping & Returns', content: <div><p>Shipping is free on prepaid orders.</p><p>For COD orders, a ₹100 COD charge is added. Pay ₹200 online at checkout and the remaining order balance to the delivery agent.</p><p>Return requests must be raised within 7 days of delivery and are subject to product condition and eligibility checks.</p><Link to="/shipping">Read shipping policy</Link> · <Link to="/returns">Read return policy</Link></div> },
              { id: 'care', title: 'Product Care', content: <div><p>Spot clean with a damp cloth for everyday marks.</p><p>Air dry away from direct heat or sunlight.</p><p>Store in a cool, dry place when not in use.</p><p>Avoid overloading beyond recommended capacity.</p></div> },
            ].map(section => (
              <section className={expandedSection === section.id ? 'is-open' : ''} key={section.id}>
                <button type="button" onClick={() => toggleSection(section.id)} aria-expanded={expandedSection === section.id}>
                  <span>{section.title}</span><Plus size={18} />
                </button>
                {expandedSection === section.id && <div className="kien-pdp-accordion-content">{section.content}</div>}
              </section>
            ))}
          </div>
        </div>
      </section>

      <div className="kien-pdp-reviews"><ProductReviews productId={product.id} /></div>

      {relatedProducts.length > 0 && (
        <section className="kien-pdp-related">
          <div className="kien-container">
            <div className="kien-pdp-related-heading"><div><p>COMPLETE YOUR KIT</p><h2>You may also like.</h2></div><Link to="/new">View all <ChevronRight size={16} /></Link></div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-8">
              {relatedProducts.map(p => <ProductCard key={p.id} product={p} />)}
            </div>
          </div>
        </section>
      )}
    </main>
  );
}
