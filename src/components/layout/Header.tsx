import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, Heart, ChevronDown, ChevronLeft, ChevronRight, X } from 'lucide-react';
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
  const iconBtn = 'relative inline-flex h-10 w-10 shrink-0 items-center justify-center text-white transition-colors hover:text-[#c6ae7a] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#c6ae7a]';
  const badge = 'absolute right-0 top-0 flex min-h-[16px] min-w-[16px] items-center justify-center rounded-full bg-[#c6ae7a] px-1 text-[9px] font-bold text-[#080808]';

  return (
    <>
      <header className={`fixed inset-x-0 top-0 z-50 bg-black text-white transition-shadow duration-300 ${scrolled ? 'shadow-[0_8px_24px_rgba(0,0,0,.35)]' : ''}`}>
        <div className="relative flex h-8 items-center justify-center border-b border-white/10 px-10 text-[10px] tracking-[0.04em] text-white/85 sm:text-xs">
          <ChevronLeft className="absolute left-4 h-3.5 w-3.5 text-white/45" />
          <p>Free Delivery Across India</p>
          <ChevronRight className="absolute right-4 h-3.5 w-3.5 text-white/45" />
        </div>

        {/* Logo row: menu and utilities share one aligned row on touch devices. */}
        <div className="relative flex h-[62px] items-center justify-between border-b border-white/10 px-3 sm:px-5 xl:justify-center">
          <button onClick={() => setMobileMenuOpen(true)} className={`xl:hidden ${iconBtn}`} aria-label="Open menu">
            <Menu className="h-5 w-5" />
          </button>
          <Link to="/" aria-label="KIEN home" className="absolute left-1/2 inline-flex -translate-x-1/2 items-center">
            <Logo variant="light" size="md" />
          </Link>
          <div className="ml-auto flex items-center gap-0.5 xl:hidden">
            <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search"><Search className="h-[19px] w-[19px]" /></button>
            <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart className="h-[19px] w-[19px]" />{wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}</Link>
            <button onClick={openCart} className={iconBtn} aria-label="Shopping bag"><ShoppingBag className="h-[19px] w-[19px]" />{totalItems > 0 && <span className={badge}>{totalItems}</span>}</button>
          </div>
          <div className="absolute right-5 hidden items-center gap-1 text-xs text-white/75 xl:flex">
            <span>English</span><ChevronDown className="h-3 w-3" />
          </div>
        </div>

        {/* Full navigation only appears when there is enough desktop width. */}
        <div className="hidden h-[52px] items-center border-b border-white/10 xl:flex">
          <div className="kien-container flex w-full items-center gap-5 xl:gap-8">
            <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search"><Search className="h-[20px] w-[20px]" /></button>
            <nav className="flex min-w-0 flex-1 items-center justify-center gap-5 2xl:gap-8">
              <div className="relative" onMouseEnter={() => setActiveMenu('sport')} onMouseLeave={() => setActiveMenu(null)}>
                <Link to="/sport" className={navLinkClass('/sport')}>Sports <ChevronDown className="ml-1 inline h-3 w-3" /></Link>
              </div>
              <div className="relative" onMouseEnter={() => setActiveMenu('lifestyle')} onMouseLeave={() => setActiveMenu(null)}>
                <Link to="/lifestyle" className={navLinkClass('/lifestyle')}>Lifestyle <ChevronDown className="ml-1 inline h-3 w-3" /></Link>
              </div>
              <Link to="/new" className={navLinkClass('/new')}>New Arrivals</Link>
              <Link to="/about" className={navLinkClass('/about')}>Our Story</Link>
            </nav>
            <div className="flex shrink-0 items-center gap-1.5">
              <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart className="h-[20px] w-[20px]" />{wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}</Link>
              <Link to="/account" className={iconBtn} aria-label="Account"><User className="h-[20px] w-[20px]" /></Link>
              <button onClick={openCart} className={iconBtn} aria-label="Shopping bag"><ShoppingBag className="h-[20px] w-[20px]" />{totalItems > 0 && <span className={badge}>{totalItems}</span>}</button>
            </div>
          </div>
        </div>

        {activeMenu && <div onMouseEnter={() => setActiveMenu(activeMenu)} onMouseLeave={() => setActiveMenu(null)}><MegaMenu type={activeMenu as 'sport' | 'lifestyle'} /></div>}
      </header>

      <div className="h-[92px] xl:h-[154px]" />
      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
