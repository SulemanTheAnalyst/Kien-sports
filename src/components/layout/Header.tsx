import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, Heart, ChevronDown, ChevronLeft, ChevronRight } from 'lucide-react';
import { Logo } from '../ui/Logo';
import { MegaMenu } from './MegaMenu';
import { MobileMenu } from './MobileMenu';
import { SearchOverlay } from './SearchOverlay';
import { useCart } from '../../context/CartContext';
import { useAuth } from '../../context/AuthContext';

export function Header() {
  const [activeMenu, setActiveMenu] = useState<string | null>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { openCart, totalItems } = useCart();
  const { wishlistCount } = useAuth();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  useEffect(() => { setMobileMenuOpen(false); setActiveMenu(null); }, [location]);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const navLinkClass = (path: string) => `whitespace-nowrap py-4 text-[13px] font-medium tracking-[0.01em] transition-colors duration-200 ${isActive(path) ? 'text-[#c6ae7a]' : 'text-white hover:text-[#c6ae7a]'}`;
  const iconBtn = 'relative inline-flex items-center justify-center p-2 text-white transition-colors hover:text-[#c6ae7a]';
  const badge = 'absolute -right-0.5 -top-0.5 flex min-h-[17px] min-w-[17px] items-center justify-center rounded-full bg-[#c6ae7a] px-1 text-[9px] font-bold text-[#080808]';

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 bg-black text-white transition-shadow duration-300 ${scrolled ? 'shadow-[0_8px_24px_rgba(0,0,0,.35)]' : ''}`}>
        {/* Announcement strip */}
        <div className="relative flex h-[32px] items-center justify-center border-b border-white/10 px-10 text-[11px] tracking-[0.04em] text-white/90 sm:text-xs">
          <span className="absolute left-4 hidden text-white/50 sm:block"><ChevronLeft className="h-4 w-4" /></span>
          <p>Free Delivery Across India</p>
          <span className="absolute right-4 hidden text-white/50 sm:block"><ChevronRight className="h-4 w-4" /></span>
        </div>

        {/* Centered KIEN wordmark */}
        <div className="relative flex h-[58px] items-center justify-center border-b border-white/10">
          <Link to="/" aria-label="KIEN home" className="inline-flex items-center">
            <Logo variant="light" size="md" />
          </Link>
          <div className="absolute right-5 hidden items-center gap-1 text-xs text-white/80 md:flex">
            <span>English</span><ChevronDown className="h-3 w-3" />
          </div>
          <button onClick={() => setMobileMenuOpen(true)} className="absolute left-4 p-2 text-white lg:hidden" aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
        </div>

        {/* Desktop navigation row, arranged like the reference */}
        <div className="hidden h-[54px] items-center border-b border-white/10 lg:flex">
          <div className="mx-auto flex w-full max-w-[1600px] items-center gap-7 px-8 xl:gap-9">
            <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search"><Search className="h-[21px] w-[21px]" /></button>
            <nav className="flex min-w-0 flex-1 items-center justify-center gap-7 overflow-x-auto [scrollbar-width:none] xl:gap-9">
              <div className="relative" onMouseEnter={() => setActiveMenu('sport')} onMouseLeave={() => setActiveMenu(null)}>
                <Link to="/sport" className={navLinkClass('/sport')}>Sports <ChevronDown className="ml-1 inline h-3 w-3" /></Link>
              </div>
              <div className="relative" onMouseEnter={() => setActiveMenu('lifestyle')} onMouseLeave={() => setActiveMenu(null)}>
                <Link to="/lifestyle" className={navLinkClass('/lifestyle')}>Lifestyle <ChevronDown className="ml-1 inline h-3 w-3" /></Link>
              </div>
              <Link to="/new" className={navLinkClass('/new')}>New Arrivals</Link>
              <Link to="/about" className={navLinkClass('/about')}>Our Story</Link>
            </nav>
            <div className="flex shrink-0 items-center gap-3">
              <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart className="h-[21px] w-[21px]" />{wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}</Link>
              <Link to="/account" className={iconBtn} aria-label="Account"><User className="h-[21px] w-[21px]" /></Link>
              <button onClick={openCart} className={iconBtn} aria-label="Shopping bag"><ShoppingBag className="h-[21px] w-[21px]" />{totalItems > 0 && <span className={badge}>{totalItems}</span>}</button>
            </div>
          </div>
        </div>

        {activeMenu && <div onMouseEnter={() => setActiveMenu(activeMenu)} onMouseLeave={() => setActiveMenu(null)}><MegaMenu type={activeMenu as 'sport' | 'lifestyle'} /></div>}
      </header>

      {/* Mobile utility row */}
      <div className="fixed right-3 top-[47px] z-[51] flex items-center gap-1 lg:hidden">
        <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search"><Search className="h-5 w-5" /></button>
        <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart className="h-5 w-5" />{wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}</Link>
        <button onClick={openCart} className={iconBtn} aria-label="Shopping bag"><ShoppingBag className="h-5 w-5" />{totalItems > 0 && <span className={badge}>{totalItems}</span>}</button>
      </div>

      <div className="h-[90px] lg:h-[144px]" />
      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
