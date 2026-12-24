import React, { useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { kienApi, ApiError } from '../../services/api';

interface WishlistButtonProps {
  productId: string;
  productName: string;
  className?: string;
  compact?: boolean;
}

/**
 * Adds/removes a product from the signed-in customer's wishlist.
 * The current list is checked only when the customer clicks, avoiding one
 * wishlist API request per product card during collection-page rendering.
 */
export function WishlistButton({
  productId,
  productName,
  className = '',
  compact = false,
}: WishlistButtonProps) {
  const { user, refreshWishlistCount } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  const toggleWishlist = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    setMessage(null);

    if (!user) {
      navigate('/account', { state: { from: location.pathname } });
      return;
    }
    if (busy) return;

    setBusy(true);
    try {
      const items = await kienApi.account.wishlist.list();
      const alreadySaved = items.some(item => item.productId === productId);
      if (alreadySaved) {
        await kienApi.account.wishlist.remove(productId);
        setSaved(false);
        setMessage('Removed from wishlist');
      } else {
        await kienApi.account.wishlist.add(productId);
        setSaved(true);
        setMessage('Added to wishlist');
      }
      await refreshWishlistCount();
    } catch (error) {
      setMessage(error instanceof ApiError ? error.message : 'Could not update wishlist. Please try again.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <span className={`kien-wishlist-control ${className}`}>
      <button
        type="button"
        onClick={toggleWishlist}
        disabled={busy}
        aria-label={saved ? `Remove ${productName} from wishlist` : `Add ${productName} to wishlist`}
        aria-pressed={saved}
        title={saved ? 'Remove from wishlist' : 'Add to wishlist'}
        className={`kien-wishlist-button ${compact ? 'is-compact' : ''} ${saved ? 'is-saved' : ''}`}
      >
        <Heart size={compact ? 17 : 20} strokeWidth={1.8} fill={saved ? 'currentColor' : 'none'} />
      </button>
      {message && <span className="sr-only" role="status">{message}</span>}
    </span>
  );
}
