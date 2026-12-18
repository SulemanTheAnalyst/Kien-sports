import { Link, useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Heart, Trash2, ShoppingBag } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';
import { kienApi } from '../services/api';
import { useAsync } from '../hooks/useApi';
import { LoadingState, ErrorState } from '../components/ui/StateViews';
import type { WishlistItem } from '../types';

export function WishlistPage() {
  const { user, initializing, refreshWishlistCount } = useAuth();
  const navigate = useNavigate();
  const { data, loading, error, reload } = useAsync(
    signal => (user ? kienApi.account.wishlist.list(signal) : Promise.resolve([] as WishlistItem[])),
    [user?.id]
  );
  const { addItem } = useCart();

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(price);
  };

  const remove = async (productId: string) => {
    await kienApi.account.wishlist.remove(productId).catch(() => undefined);
    await refreshWishlistCount();
    reload();
  };

  const addToBag = async (item: WishlistItem) => {
    // The wishlist item only references a product; we fetch the full product
    // so the add-to-bag uses real, current variants from the server.
    try {
      const product = await kienApi.products.bySlug(item.slug);
      await addItem(product, item.color);
    } catch {
      navigate(`/products/${item.slug}`);
    }
  };

  const wishlistItems = data ?? [];
  const showAuthGate = !initializing && !user;

  return (
    <main className="kien-wishlist-page">
      <section className="relative h-[40vh] md:h-[50vh] bg-kien-black overflow-hidden">
        <div className="absolute inset-0 flex items-center justify-center text-center kien-container">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.7 }}
          >
            <Heart className="w-12 h-12 mx-auto mb-4 text-white" />
            <h1 className="text-display font-black uppercase text-white tracking-tight">
              Wishlist
            </h1>
            <p className="mt-4 text-base text-white/60">
              {user ? `${wishlistItems.length} ${wishlistItems.length === 1 ? 'item' : 'items'} saved` : 'Save items you love'}
            </p>
          </motion.div>
        </div>
      </section>

      <section className="kien-section bg-white">
        <div className="kien-container">
          {initializing || (user && loading) ? (
            <LoadingState label="Loading Wishlist" />
          ) : showAuthGate ? (
            <div className="text-center py-16">
              <Heart className="w-16 h-16 mx-auto mb-6 text-kien-light-grey" />
              <h2 className="text-xl font-bold mb-2">Sign in to view your wishlist</h2>
              <p className="text-kien-grey mb-8">Your saved items are tied to your KIEN account.</p>
              <Link to="/account">
                <Button variant="primary">Sign In</Button>
              </Link>
            </div>
          ) : error ? (
            <ErrorState message={error} onRetry={reload} />
          ) : wishlistItems.length === 0 ? (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5 }}
              className="text-center py-16"
            >
              <Heart className="w-16 h-16 mx-auto mb-6 text-kien-light-grey" />
              <h2 className="text-xl font-bold mb-2">Your wishlist is empty</h2>
              <p className="text-kien-grey mb-8">Save items you love by clicking the heart icon on product pages.</p>
              <Link to="/sport">
                <Button variant="primary">Start Shopping</Button>
              </Link>
            </motion.div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {wishlistItems.map((item, index) => (
                <motion.div
                  key={item.productId}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.5, delay: index * 0.1 }}
                  className="group border border-kien-light-grey"
                >
                  <Link to={`/products/${item.slug}`} className="block">
                    <div className="aspect-[4/5] bg-kien-stone overflow-hidden">
                      {item.image ? (
                        <img
                          src={item.image}
                          alt={item.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <span className="w-full h-full flex items-center justify-center text-xs uppercase tracking-wider text-kien-grey">KIEN</span>
                      )}
                    </div>
                  </Link>
                  <div className="p-4">
                    <Link to={`/products/${item.slug}`} className="block">
                      <h3 className="text-sm font-semibold group-hover:text-kien-grey transition-colors">
                        {item.name}
                      </h3>
                    </Link>
                    <p className="text-xs text-kien-grey mt-1">{item.color}</p>
                    <p className="text-sm font-bold mt-2">{formatPrice(item.price)}</p>
                    <div className="flex items-center gap-2 mt-3">
                      <span className={`w-2 h-2 rounded-full ${item.inStock ? 'bg-green-500' : 'bg-red-500'}`} />
                      <span className="text-xs text-kien-grey">{item.inStock ? 'In Stock' : 'Out of Stock'}</span>
                    </div>
                    <div className="flex gap-2 mt-4">
                      <Button
                        variant="primary"
                        size="sm"
                        className="flex-1"
                        disabled={!item.inStock}
                        onClick={() => void addToBag(item)}
                      >
                        <ShoppingBag className="w-3.5 h-3.5 mr-1.5" />
                        Add to Bag
                      </Button>
                      <button
                        onClick={() => void remove(item.productId)}
                        className="p-2.5 border border-kien-light-grey hover:border-kien-black transition-colors"
                        aria-label="Remove from wishlist"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </motion.div>
              ))}
            </div>
          )}
        </div>
      </section>
    </main>
  );
}
