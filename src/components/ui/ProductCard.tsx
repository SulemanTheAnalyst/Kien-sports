import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShoppingBag } from 'lucide-react';
import { WishlistButton } from './WishlistButton';
import { Product, ProductVariant } from '../../types';
import { useCart } from '../../context/CartContext';

interface ProductCardProps {
  product: Product;
  variant?: 'default' | 'large';
  theme?: 'light' | 'dark' | 'champagne';
}

function firstPurchasableVariant(product: Product): ProductVariant | undefined {
  const variants = product.variants ?? [];
  return variants.find(v => v.availableQty > 0);
}

export function ProductCard({
  product,
  variant = 'default',
  theme = 'light',
}: ProductCardProps) {
  const [isHovered, setIsHovered] = useState(false);
  const { addItem } = useCart();

  const dark = theme === 'dark';
  const champagne = theme === 'champagne';

  const purchasable = firstPurchasableVariant(product);

  const handleQuickAdd = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (!purchasable) return;

    await addItem(
      product,
      purchasable.colorName,
      purchasable.size ?? undefined
    ).catch(() => undefined);
  };

  const formatPrice = (price: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);

  return (
    <Link
      to={`/products/${product.slug}`}
      className={`group block kien-product-card ${
        champagne ? 'kien-product-card-champagne' : ''
      }`}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div
        className={`relative overflow-hidden ${
          champagne
            ? 'kien-product-card-image'
            : dark
              ? 'bg-kien-charcoal'
              : 'bg-kien-stone'
        } ${
          variant === 'large' ? 'aspect-[3/4]' : 'aspect-[4/5]'
        }`}
      >
        <img
          src={product.images[0]}
          alt={product.name}
          className={`h-full w-full object-cover transition-transform duration-500 ${
            isHovered ? 'scale-105' : 'scale-100'
          }`}
          loading="lazy"
        />

        {product.images[1] && (
          <img
            src={product.images[1]}
            alt={`${product.name} alternate view`}
            className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-500 ${
              isHovered ? 'opacity-100' : 'opacity-0'
            }`}
            loading="lazy"
          />
        )}

        {product.isNewArrival && (
          <span className="kien-product-badge">
            New
          </span>
        )}
        <WishlistButton
          productId={product.id}
          productName={product.name}
          className="kien-product-wishlist-position"
          compact
        />

        {purchasable ? (
          <button
            onClick={handleQuickAdd}
            className="kien-product-quick-add"
            aria-label={`Quick add ${product.name} to bag`}
          >
            <ShoppingBag size={17} strokeWidth={1.7} />
          </button>
        ) : (
          <span className="kien-product-sold-out">
            Sold Out
          </span>
        )}
      </div>

      <div className="mt-3 space-y-1.5">
        <p
          className={`text-[10px] font-medium uppercase tracking-[.12em] ${
            champagne
              ? 'text-[#777064]'
              : dark
                ? 'text-white/50'
                : 'text-kien-grey'
          }`}
        >
          {product.category === 'sport' ? 'Sport' : 'Lifestyle'}
          {' / '}
          {product.subcategory.replace('-', ' ')}
        </p>

        <h3
          className={`text-sm font-semibold transition-colors duration-200 ${
            champagne
              ? 'text-[#25231f] group-hover:text-[#8c7651]'
              : dark
                ? 'text-white group-hover:text-white/60'
                : 'text-kien-black group-hover:text-kien-grey'
          }`}
        >
          {product.name}
        </h3>

        <div className="flex items-center gap-2">
          <p
            className={`text-sm font-bold ${
              champagne ? 'text-[#25231f]' : dark ? 'text-white' : ''
            }`}
          >
            {formatPrice(product.price)}
          </p>

          {product.compareAtPrice && (
            <p
              className={`text-sm line-through ${
                champagne
                  ? 'text-[#999184]'
                  : dark
                    ? 'text-white/40'
                    : 'text-kien-grey'
              }`}
            >
              {formatPrice(product.compareAtPrice)}
            </p>
          )}
        </div>

        <div className="flex gap-1.5 pt-1">
          {product.colors.map(color => (
            <span
              key={color.name}
              className={`h-3.5 w-3.5 rounded-full border ${
                champagne
                  ? 'border-[#bdb5a7]'
                  : dark
                    ? 'border-white/30'
                    : 'border-kien-light-grey'
              }`}
              style={{ backgroundColor: color.hex }}
              title={color.name}
            />
          ))}
        </div>
      </div>
    </Link>
  );
}