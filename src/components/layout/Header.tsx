import { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Search, User, ShoppingBag, Menu, Heart } from 'lucide-react';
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
    const handleScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);
  useEffect(() => { setMobileMenuOpen(false); setActiveMenu(null); }, [location]);

  const isActive = (path: string) => location.pathname === path || location.pathname.startsWith(path + '/');
  const navLinkClass = (path: string) => `text-[11px] font-semibold uppercase tracking-[0.16em] transition-colors duration-200 py-6 ${isActive(path) ? 'text-kien-royal' : 'text-kien-black hover:text-kien-royal'}`;
  const iconBtn = 'relative p-2 text-kien-black hover:text-kien-royal transition-colors';
  const badge = 'absolute -top-0.5 -right-0.5 bg-kien-aqua-dark text-white text-[9px] font-bold flex items-center justify-center rounded-full min-w-[18px] min-h-[18px]';

  return (
    <>
      <header className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${scrolled ? 'bg-kien-black/95 backdrop-blur-md border-b border-kien-light-grey shadow-sm' : 'bg-kien-black border-b border-kien-light-grey/70'}`}>
        <div className="kien-container">
          <div className="flex items-center justify-between h-[68px] lg:h-[76px]">
            <div className="flex items-center gap-8 lg:gap-12">
              <Link to="/" className="flex-shrink-0" aria-label="KIEN home"><Logo variant="light" size="md" /></Link>
              <nav className="hidden lg:flex items-center gap-8">
                <div onMouseEnter={() => setActiveMenu('sport')} onMouseLeave={() => setActiveMenu(null)}><Link to="/sport" className={navLinkClass('/sport')}>Sports</Link></div>
                <div onMouseEnter={() => setActiveMenu('lifestyle')} onMouseLeave={() => setActiveMenu(null)}><Link to="/lifestyle" className={navLinkClass('/lifestyle')}>Lifestyle</Link></div>
                <Link to="/new" className={navLinkClass('/new')}>New Arrivals</Link>
                <Link to="/about" className={navLinkClass('/about')}>Our Story</Link>
              </nav>
            </div>
            <div className="flex items-center gap-1 lg:gap-3">
              <button onClick={() => setSearchOpen(true)} className={iconBtn} aria-label="Search"><Search className="w-5 h-5" /></button>
              <Link to="/wishlist" className={iconBtn} aria-label="Wishlist"><Heart className="w-5 h-5" />{wishlistCount > 0 && <span className={badge}>{wishlistCount}</span>}</Link>
              <Link to="/account" className={`hidden sm:block ${iconBtn}`} aria-label="Account"><User className="w-5 h-5" /></Link>
              <button onClick={openCart} className={iconBtn} aria-label="Shopping bag"><ShoppingBag className="w-5 h-5" />{totalItems > 0 && <span className={badge}>{totalItems}</span>}</button>
              <button onClick={() => setMobileMenuOpen(true)} className="lg:hidden p-2 text-kien-black" aria-label="Open menu"><Menu className="w-5 h-5" /></button>
            </div>
          </div>
        </div>
        {activeMenu && <div onMouseEnter={() => setActiveMenu(activeMenu)} onMouseLeave={() => setActiveMenu(null)}><MegaMenu type={activeMenu as 'sport' | 'lifestyle'} /></div>}
      </header>
      <div className="h-[68px] lg:h-[76px]" />
      <MobileMenu isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} />
      <SearchOverlay isOpen={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
