import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { Product, ProductVariant } from '../../types';
import { useCart } from '../../context/CartContext';

interface ProductCardProps {
  product: Product;
  variant?: 'default' | 'large';
  /** 'dark' renders the card on the dark storefront surfaces (homepage grid).
   *  Defaults to 'light' so existing catalog pages are unchanged. */
  theme?: 'light' | 'dark';
}

function firstPurchasableVariant(product: Product): ProductVariant | undefined {
  const variants = product.variants ?? [];
  return variants.find(v => v.availableQty > 0);
}

export function ProductCard({ product, variant = 'default', theme = 'light' }: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { addItem } = useCart();
  const dark = theme === 'dark';

  const purchasable = firstPurchasableVariant(product);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    if (!purchasable) return;
    await addItem(product, purchasable.colorName, purchasable.size ?? undefined).catch(() => undefined);
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  return (
    <Link
      to={`/products/${product.slug}`}
      className="group block"
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className={`relative overflow-hidden ${dark ? 'bg-kien-charcoal' : 'bg-kien-stone'} ${variant === 'large' ? 'aspect-[3/4]' : 'aspect-[4/5]'}`}>
        <img
          src={product.images[0]}
          alt={product.name}
          className={`w-full h-full object-cover transition-transform duration-600 ${isHovered ? 'scale-105' : 'scale-100'}`}
          loading="lazy"
        />
        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={`${product.name} alternate view`}
            className={`absolute inset-0 w-full h-full object-cover transition-opacity duration-600 ${isHovered ? 'opacity-100' : 'opacity-0'}`}
            loading="lazy"
          />
        )}

        {product.isNewArrival && (
          <span className={`absolute top-3 left-3 px-3 py-1 ${dark ? 'bg-kien-royal' : 'bg-kien-black'} text-white text-[10px] font-bold uppercase tracking-widest`}>
            New
          </span>
        )}

        {purchasable ? (
          <button
            onClick={handleQuickAdd}
            className={`absolute bottom-3 right-3 w-10 h-10 ${dark ? 'bg-kien-royal hover:bg-kien-royal-dark' : 'bg-kien-black hover:bg-kien-charcoal'} text-white flex items-center justify-center transition-all duration-300 ${isHovered ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
            aria-label="Quick add to bag"
          >
            <ShoppingBag className="w-4 h-4" />
          </button>
        ) : (
          <span className="absolute bottom-3 right-3 px-3 py-1 bg-white/90 text-kien-black text-[10px] font-bold uppercase tracking-widest">
            Sold Out
          </span>
        )}
      </div>

      <div className="mt-4 space-y-1.5">
        <p className={`text-[11px] font-medium uppercase tracking-wider ${dark ? 'text-white/50' : 'text-kien-grey'}`}>
          {product.category === 'sport' ? 'Sport' : 'Lifestyle'} / {product.subcategory.replace('-', ' ')}
        </p>
        <h3 className={`text-sm font-semibold ${dark ? 'text-white group-hover:text-white/60' : 'text-kien-black group-hover:text-kien-grey'} transition-colors duration-200`}>
          {product.name}
        </h3>
        <div className="flex items-center gap-2">
          <p className={`text-sm font-bold ${dark ? 'text-white' : ''}`}>{formatPrice(product.price)}</p>
          {product.compareAtPrice && (
            <p className={`text-sm ${dark ? 'text-white/40' : 'text-kien-grey'} line-through`}>{formatPrice(product.compareAtPrice)}</p>
          )}
        </div>
        <div className="flex gap-1.5 pt-1">
          {product.colors.map(color => (
            <span
              key={color.name}
              className={`w-3.5 h-3.5 rounded-full border ${dark ? 'border-white/30' : 'border-kien-light-grey'}`}
              style={{ backgroundColor: color.hex }}
              title={color.name}
            />
          ))}
        </div>
      </div>
    </Link>
  );
}
