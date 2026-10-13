import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { kienApi, ApiError } from '../services/api';
import type { Cart, CartItem, Product, ProductVariant } from '../types';

/**
 * Server-backed cart.
 *
 * The backend owns the cart via the httpOnly `kien_cart` cookie (guest-friendly,
 * merged on login). Prices, stock and totals are always resolved server-side;
 * this context never computes or trusts local pricing.
 */

interface CartContextType {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  /** Resolves the selected color/size to a variant and adds it to the server cart. */
  addItem: (product: Product, color: string, size?: string, quantity?: number) => Promise<void>;
  removeItem: (itemId: string) => Promise<void>;
  updateQuantity: (itemId: string, quantity: number) => Promise<void>;
  totalItems: number;
  subtotal: number;
  shipping: number;
  total: number;
  loading: boolean;
  /** Last cart operation error (e.g. OUT_OF_STOCK). User-safe message from the API. */
  error: string | null;
  clearError: () => void;
  refresh: () => Promise<void>;
}

const CartContext = createContext<CartContextType | undefined>(undefined);

const EMPTY_CART: Cart = { id: '', items: [], totalItems: 0, subtotal: 0, shipping: 0, total: 0 };

function resolveVariant(product: Product, color: string, size?: string): ProductVariant | undefined {
  const variants = product.variants ?? [];
  if (variants.length === 0) return undefined;
  if (size) {
    return variants.find(v => v.colorName === color && v.size === size);
  }
  return (
    variants.find(v => v.colorName === color && !v.size && v.availableQty > 0) ??
    variants.find(v => v.colorName === color && v.availableQty > 0) ??
    variants.find(v => v.colorName === color)
  );
}

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [cart, setCart] = useState<Cart>(EMPTY_CART);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const next = await kienApi.cart.get();
      setCart(next);
    } catch {
      // Cart read failures leave the last known state intact; the drawer and
      // checkout surface their own errors. No mock fallback.
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);
  const clearError = useCallback(() => setError(null), []);

  const addItem = useCallback(
    async (product: Product, color: string, size?: string, quantity = 1) => {
      const variant = resolveVariant(product, color, size);
      if (!variant) {
        setError('This option is currently unavailable.');
        return;
      }
      if (variant.availableQty <= 0) {
        setError('This item is out of stock.');
        return;
      }
      try {
        setError(null);
        const next = await kienApi.cart.addItem(variant.id, Math.min(quantity, variant.availableQty));
        setCart(next);
        setIsOpen(true);
      } catch (err) {
        setError(err instanceof ApiError ? err.message : 'Could not add this item. Please try again.');
        throw err;
      }
    },
    []
  );

  const removeItem = useCallback(async (itemId: string) => {
    try {
      setError(null);
      setCart(await kienApi.cart.removeItem(itemId));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not remove this item.');
    }
  }, []);

  const updateQuantity = useCallback(async (itemId: string, quantity: number) => {
    try {
      setError(null);
      if (quantity <= 0) {
        setCart(await kienApi.cart.removeItem(itemId));
        return;
      }
      setCart(await kienApi.cart.updateItem(itemId, quantity));
    } catch (err) {
      setError(err instanceof ApiError ? err.message : 'Could not update your bag.');
      // Re-sync with the server so the UI never drifts from the truth.
      void refresh();
    }
  }, [refresh]);

  const value = useMemo<CartContextType>(
    () => ({
      items: cart.items,
      isOpen,
      openCart,
      closeCart,
      addItem,
      removeItem,
      updateQuantity,
      totalItems: cart.totalItems,
      subtotal: cart.subtotal,
      shipping: cart.shipping,
      total: cart.total,
      loading,
      error,
      clearError,
      refresh,
    }),
    [cart, isOpen, openCart, closeCart, addItem, removeItem, updateQuantity, loading, error, clearError, refresh]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextType {
  const context = useContext(CartContext);
  if (!context) {
    throw new Error('useCart must be used within a CartProvider');
  }
  return context;
}
