import { useState } from 'react';
import { Link } from 'react-router-dom';
import { X, ChevronRight, User, Heart } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { useCategories } from '../../hooks/useApi';

interface MobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

type MenuWorld = 'sport' | 'lifestyle';

export function MobileMenu({ isOpen, onClose }: MobileMenuProps) {
  const [expanded, setExpanded] = useState<MenuWorld | null>(null);

  const {
    data: sportCategories,
    loading: sportLoading,
    error: sportError,
  } = useCategories('sport');
  const {
    data: lifestyleCategories,
    loading: lifestyleLoading,
    error: lifestyleError,
  } = useCategories('lifestyle');

  if (!isOpen) return null;

  const border = 'border-b border-white/15';
  const primaryLink = 'block text-[15px] font-medium text-white/90 transition-colors hover:text-[#c6ae7a]';
  const secondaryLink = 'block text-sm font-medium text-white/90 transition-colors hover:text-[#c6ae7a]';
  const comingSoon = 'text-sm text-white/50';

  const renderCategoryPanel = (
    world: MenuWorld,
    categories: typeof sportCategories,
    loading: boolean,
    error: unknown,
  ) => (
    <div className="grid grid-cols-2 gap-5 border-t border-white/10 px-1 pb-5 pt-5">
      <div className="min-w-0">
        <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
          {world === 'sport' ? 'Sport Categories' : 'Lifestyle Categories'}
        </h3>
        {loading ? (
          <p className="text-xs text-white/50">Loading categories…</p>
        ) : error ? (
          <p className="text-xs text-white/50">Categories are unavailable right now.</p>
        ) : categories?.length ? (
          <ul className="space-y-4">
            {categories.map((category) => (
              <li key={category.slug}>
                {category.hasProducts ? (
                  <Link
                    to={`/${world}/${category.slug}`}
                    onClick={onClose}
                    className={secondaryLink}
                  >
                    {category.name}
                  </Link>
                ) : (
                  <span className={comingSoon}>
                    {category.name}
                    <span className="ml-1 text-[10px] text-white/35">Coming Soon</span>
                  </span>
                )}
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-xs text-white/50">No categories yet.</p>
        )}
      </div>

      <div className="min-w-0">
        <h3 className="mb-4 text-[10px] font-bold uppercase tracking-[0.16em] text-white/50">
          Featured
        </h3>
        <ul className="space-y-4">
          <li>
            <Link to="/new" onClick={onClose} className={primaryLink}>
              New Arrivals
            </Link>
          </li>
          <li>
            <Link to={`/${world}`} onClick={onClose} className={primaryLink}>
              All {world === 'sport' ? 'Sport' : 'Lifestyle'}
            </Link>
          </li>
        </ul>
      </div>
    </div>
  );

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        className="absolute inset-0 bg-black/70"
        onClick={onClose}
        aria-label="Close navigation menu"
      />
      <div className="absolute inset-y-0 left-0 flex w-full max-w-md flex-col overflow-y-auto bg-[#080808] text-white shadow-2xl kien-safe-bottom">
        <div className={`flex shrink-0 items-center justify-between border-b border-white/15 p-4`}>
          <Logo variant="light" size="sm" />
          <button
            type="button"
            onClick={onClose}
            className="rounded p-2 text-white transition-colors hover:text-[#c6ae7a]"
            aria-label="Close menu"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <nav className="flex-1 px-4">
          <div>
            <section className={border}>
              <button
                type="button"
                onClick={() => setExpanded(expanded === 'sport' ? null : 'sport')}
                aria-expanded={expanded === 'sport'}
                aria-controls="mobile-sport-submenu"
                className="flex w-full items-center justify-between py-5 text-left text-sm font-bold uppercase tracking-wider text-white transition-colors hover:text-[#c6ae7a]"
              >
                Sport
                <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${expanded === 'sport' ? 'rotate-90' : ''}`} />
              </button>
              {expanded === 'sport' && (
                <div id="mobile-sport-submenu">
                  {renderCategoryPanel('sport', sportCategories, sportLoading, sportError)}
                </div>
              )}
            </section>

            <section className={border}>
              <button
                type="button"
                onClick={() => setExpanded(expanded === 'lifestyle' ? null : 'lifestyle')}
                aria-expanded={expanded === 'lifestyle'}
                aria-controls="mobile-lifestyle-submenu"
                className="flex w-full items-center justify-between py-5 text-left text-sm font-bold uppercase tracking-wider text-white transition-colors hover:text-[#c6ae7a]"
              >
                Lifestyle
                <ChevronRight className={`h-4 w-4 transition-transform duration-200 ${expanded === 'lifestyle' ? 'rotate-90' : ''}`} />
              </button>
              {expanded === 'lifestyle' && (
                <div id="mobile-lifestyle-submenu">
                  {renderCategoryPanel('lifestyle', lifestyleCategories, lifestyleLoading, lifestyleError)}
                </div>
              )}
            </section>

            <Link to="/new" onClick={onClose} className={`block py-5 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:text-[#c6ae7a] ${border}`}>
              New &amp; Featured
            </Link>
            <Link to="/about" onClick={onClose} className={`block py-5 text-sm font-bold uppercase tracking-wider text-white transition-colors hover:text-[#c6ae7a] ${border}`}>
              About
            </Link>
          </div>

          <div className="mt-7 space-y-5 border-t border-white/15 py-6">
            <Link to="/wishlist" onClick={onClose} className="flex items-center gap-3 text-sm font-medium text-white/90 transition-colors hover:text-[#c6ae7a]">
              <Heart className="h-4 w-4" />
              Wishlist
            </Link>
            <Link to="/account" onClick={onClose} className="flex items-center gap-3 text-sm font-medium text-white/90 transition-colors hover:text-[#c6ae7a]">
              <User className="h-4 w-4" />
              Account
            </Link>
          </div>
        </nav>
      </div>
    </div>
  );
}
