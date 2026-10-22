import {useEffect, useState} from 'react';
import { Link } from 'react-router-dom';
import { X, Plus, Minus, Trash2 } from 'lucide-react';
import { useCart } from '../../context/CartContext';
import { Button } from '../ui/Button';
import { kienApi } from '../../services/api';
import { Product } from '../../types';

export function CartDrawer() {
  const { items, isOpen, closeCart, updateQuantity, removeItem, subtotal, error, clearError, loading } = useCart();
  const [suggestedProducts, setSuggestedProducts] = useState<Product[]>([]);

  // Suggestions come from the live catalog (never hard-coded products).
  useEffect(() => {
    if (!isOpen || suggestedProducts.length > 0) return;
    let cancelled = false;
    kienApi.products
      .list({ limit: 8 })
      .then(result => {
        if (!cancelled) setSuggestedProducts(result.data);
      })
      .catch(() => {
        // If the catalog cannot be loaded we show no suggestions, not fake ones.
      });
    return () => {
      cancelled = true;
    };
  }, [isOpen, suggestedProducts.length]);

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const suggestions = suggestedProducts
    .filter(p => !items.find(item => item.productId === p.id))
    .slice(0, 2);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[60]">
      <div className="absolute inset-0 bg-black/40" onClick={closeCart} />
      <div className="absolute inset-y-0 right-0 w-full max-w-md bg-white flex flex-col">
        <div className="flex items-center justify-between px-6 py-5 border-b border-kien-light-grey">
          <h2 className="text-sm font-bold uppercase tracking-widest">
            Your Bag ({loading ? '—' : items.length})
          </h2>
          <button onClick={closeCart} className="p-1" aria-label="Close bag">
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          {items.length === 0 ? (
            <div className="flex flex-col items-center justify-center h-full px-6 text-center">
              <p className="text-sm text-kien-grey mb-6">
                {loading ? 'Loading your bag…' : 'Your bag is empty.'}
              </p>
              <Button variant="primary" onClick={closeCart}>
                Continue Shopping
              </Button>
            </div>
          ) : (
            <div className="px-6 py-4 space-y-6">
              {items.map(item => (
                <div key={item.id} className="flex gap-4">
                  <Link
                    to={`/products/${item.slug}`}
                    onClick={closeCart}
                    className="w-20 h-24 bg-kien-stone flex-shrink-0 overflow-hidden"
                  >
                    {item.image ? (
                      <img
                        src={item.image}
                        alt={item.name}
                        onError={e => {
                          // Branded fallback instead of a broken-image icon.
                          const img = e.currentTarget;
                          if (!img.src.startsWith('data:')) {
                            img.src =
                              "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='80' height='100'><rect width='100%' height='100%' fill='%23EDECEA'/><text x='50%' y='52%' text-anchor='middle' fill='%238A8A8A' font-family='sans-serif' font-size='11' letter-spacing='2'>KIEN</text></svg>";
                          }
                        }}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="w-full h-full flex items-center justify-center text-[10px] uppercase tracking-wider text-kien-grey">KIEN</span>
                    )}
                  </Link>
                  <div className="flex-1 min-w-0">
                    <Link
                      to={`/products/${item.slug}`}
                      onClick={closeCart}
                      className="text-sm font-semibold hover:text-kien-grey transition-colors line-clamp-1"
                    >
                      {item.name}
                    </Link>
                    <p className="text-xs text-kien-grey mt-0.5">
                      {item.color}
                      {item.size ? ` — ${item.size}` : ''}
                    </p>
                    <p className="text-sm font-bold mt-1">{formatPrice(item.unitPrice)}</p>

                    <div className="flex items-center justify-between mt-3">
                      <div className="flex items-center border border-kien-light-grey">
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                          className="p-1.5 hover:bg-kien-stone transition-colors"
                          aria-label="Decrease quantity"
                        >
                          <Minus className="w-3 h-3" />
                        </button>
                        <span className="px-3 text-xs font-semibold">{item.quantity}</span>
                        <button
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                          className="p-1.5 hover:bg-kien-stone transition-colors"
                          aria-label="Increase quantity"
                        >
                          <Plus className="w-3 h-3" />
                        </button>
                      </div>
                      <button
                        onClick={() => removeItem(item.id)}
                        className="p-1.5 text-kien-grey hover:text-kien-black transition-colors"
                        aria-label="Remove item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}

              {suggestions.length > 0 && (
                <div className="pt-6 border-t border-kien-light-grey">
                  <h3 className="text-xs font-bold uppercase tracking-widest text-kien-grey mb-4">
                    You May Also Like
                  </h3>
                  <div className="space-y-3">
                    {suggestions.map(product => (
                      <Link
                        key={product.id}
                        to={`/products/${product.slug}`}
                        onClick={closeCart}
                        className="flex gap-3 group"
                      >
                        <div className="w-14 h-14 bg-kien-stone flex-shrink-0 overflow-hidden">
                          <img src={product.images[0]} alt={product.name} className="w-full h-full object-cover" />
                        </div>
                        <div>
                          <p className="text-xs font-semibold group-hover:text-kien-grey transition-colors">
                            {product.name}
                          </p>
                          <p className="text-xs font-bold mt-0.5">{formatPrice(product.price)}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {error && (
          <div className="px-6 py-3 bg-kien-stone border-t border-kien-light-grey flex items-center justify-between gap-4">
            <p className="text-xs text-kien-black">{error}</p>
            <button onClick={clearError} className="p-1 text-kien-grey hover:text-kien-black" aria-label="Dismiss error">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {items.length > 0 && (
          <div className="px-6 py-5 border-t border-kien-light-grey space-y-4">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold uppercase tracking-wider">Subtotal</span>
              <span className="text-sm font-bold">{formatPrice(subtotal)}</span>
            </div>
            <p className="text-[11px] text-kien-grey">Shipping calculated at checkout.</p>
            <Link to="/checkout" onClick={closeCart}>
              <Button variant="primary" className="w-full">
                Checkout
              </Button>
            </Link>
            <button
              onClick={closeCart}
              className="w-full text-center text-xs font-medium uppercase tracking-wider text-kien-grey hover:text-kien-black transition-colors py-2"
            >
              Continue Shopping
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
