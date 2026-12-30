import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ChevronDown,
  ChevronRight,
  Heart,
  LogOut,
  Menu,
  Search,
  ShoppingBag,
  Tag,
  User,
  X,
} from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import { useAuth } from '../../hooks/useAuth';
import { useWishlist } from '../../hooks/useWishlist';
import { APP_NAME } from '../../utils/constants';
import { getDefaultDashboardPath } from '../../utils/routing';
import { HeaderSearchBar } from './HeaderSearchBar';

const subBarLinkClass = ({ isActive }) =>
  `inline-flex h-10 shrink-0 items-center whitespace-nowrap border-b-2 px-2.5 text-xs font-medium transition sm:text-[13px] ${
    isActive
      ? 'border-brand-400 text-brand-400'
      : 'border-transparent text-slate-100 hover:border-white/50 hover:text-white'
  }`;

const mobileLinkClass = ({ isActive }) =>
  `flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium transition ${
    isActive
      ? 'bg-brand-50 text-brand-700'
      : 'text-slate-800 hover:bg-slate-100 hover:text-navy-900'
  }`;

export const Header = ({ siteSettings = null }) => {
  const { user, isAuthenticated, logout } = useAuth();
  const { wishlistCount } = useWishlist();
  const location = useLocation();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [mobileCatsOpen, setMobileCatsOpen] = useState(true);
  const [catOpen, setCatOpen] = useState(false);
  const catDropdownRef = useRef(null);

  const { data: catData } = useQuery({
    queryKey: ['categories-public', 'tree'],
    queryFn: () => categoryService.list({ tree: true }),
    staleTime: 5 * 60 * 1000,
  });

  const categories = catData?.data?.categories || [];
  const siteName = siteSettings?.siteName || APP_NAME;
  const logoUrl = siteSettings?.logo?.url || '';

  useEffect(() => {
    setMobileOpen(false);
    setMobileSearchOpen(false);
    setCatOpen(false);
  }, [location.pathname, location.search]);

  useEffect(() => {
    const onOutside = (e) => {
      if (catDropdownRef.current && !catDropdownRef.current.contains(e.target)) {
        setCatOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') {
        setCatOpen(false);
        setMobileOpen(false);
        setMobileSearchOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = mobileOpen ? 'hidden' : '';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 shadow-md">
      {/* Tier 1: Main Amazon/Flipkart Dark Header (#131921) */}
      <div className="bg-navy-900 text-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 lg:px-8">
          {/* Left: Hamburger + Brand Logo */}
          <div className="flex min-w-0 shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileSearchOpen(false);
                setMobileOpen(true);
              }}
              className="shrink-0 rounded-md p-2 text-white transition hover:bg-navy-700 lg:hidden"
              aria-label="Open menu"
              aria-expanded={mobileOpen}
            >
              <Menu className="h-5 w-5" />
            </button>

            <Link
              to="/"
              className="flex min-w-0 items-center gap-2 rounded-md px-1.5 py-1 transition hover:ring-1 hover:ring-white/60"
            >
              {logoUrl ? (
                <img
                  src={logoUrl}
                  alt={siteName}
                  className="h-8 w-auto max-w-[120px] object-contain"
                />
              ) : (
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-brand-500 text-navy-900 shadow-sm sm:h-9 sm:w-9">
                  <ShoppingBag className="h-4 w-4 sm:h-5 sm:w-5" />
                </span>
              )}
              <div className="min-w-0 leading-none">
                <span className="block truncate text-sm font-extrabold tracking-tight text-white sm:text-lg">
                  {siteName}
                </span>
                <span className="hidden text-[10px] font-medium text-brand-400 sm:block">
                  Compare · Save · Shop
                </span>
              </div>
            </Link>
          </div>

          {/* Center: Prominent Marketplace Search Bar (Desktop/Tablet) */}
          <div className="hidden min-w-0 flex-1 max-w-2xl md:block">
            <HeaderSearchBar />
          </div>

          {/* Right: Search (mobile) + Wishlist + Account */}
          <div className="flex shrink-0 items-center gap-1 sm:gap-2">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                setMobileSearchOpen((v) => !v);
              }}
              className={`rounded-md p-2 text-white transition md:hidden ${
                mobileSearchOpen ? 'bg-brand-500 text-navy-900' : 'hover:bg-navy-700'
              }`}
              aria-label={mobileSearchOpen ? 'Close search' : 'Open search'}
              aria-expanded={mobileSearchOpen}
            >
              {mobileSearchOpen ? <X className="h-5 w-5" /> : <Search className="h-5 w-5" />}
            </button>

            <Link
              to="/wishlist"
              className="relative flex items-center gap-1.5 rounded-md px-2 py-1.5 text-white transition hover:ring-1 hover:ring-white/60 sm:px-2.5"
              aria-label="Wishlist"
              title="Saved Wishlist"
            >
              <div className="relative">
                <Heart className="h-5 w-5" />
                {wishlistCount > 0 && (
                  <span className="absolute -right-2 -top-1.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-brand-500 px-1 text-[10px] font-extrabold text-navy-900">
                    {wishlistCount > 99 ? '99+' : wishlistCount}
                  </span>
                )}
              </div>
              <span className="hidden text-xs font-bold xl:inline">Wishlist</span>
            </Link>

            {isAuthenticated ? (
              <Link
                to={getDefaultDashboardPath(user?.role)}
                className="flex shrink-0 items-center gap-2 rounded-md px-2 py-1 text-white transition hover:ring-1 hover:ring-white/60 sm:px-2.5"
                title="Open account / dashboard"
              >
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-navy-900">
                  {(user?.name || 'U').charAt(0).toUpperCase()}
                </span>
                <div className="hidden leading-tight sm:block">
                  <p className="max-w-[96px] truncate text-[10px] text-slate-300">
                    Hello, {user?.name?.split(' ')[0]}
                  </p>
                  <p className="text-xs font-bold text-white">Account</p>
                </div>
              </Link>
            ) : (
              <Link
                to="/login"
                className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md bg-brand-500 px-2.5 py-2 text-xs font-bold text-navy-900 shadow-sm transition hover:bg-brand-400 sm:px-4 sm:text-sm"
              >
                <User className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">Sign In</span>
              </Link>
            )}
          </div>
        </div>

        {/* Mobile Expandable Search Row */}
        {mobileSearchOpen && (
          <div className="border-t border-navy-700 bg-navy-800 px-3 py-2.5 md:hidden">
            <HeaderSearchBar autoFocus onNavigate={() => setMobileSearchOpen(false)} />
          </div>
        )}
      </div>

      {/* Tier 2: Secondary Marketplace Sub-Navigation Bar (#232F3E) */}
      <div className="bg-navy-800 text-white">
        <div className="mx-auto flex h-10 max-w-7xl items-center justify-between gap-2 px-3 sm:px-6 lg:px-8">
          <div className="flex min-w-0 flex-1 items-center gap-0.5 sm:gap-1">
            {/* Categories Dropdown Trigger (outside overflow container so dropdown never clips) */}
            <div
              ref={catDropdownRef}
              className="relative shrink-0"
              onMouseEnter={() => setCatOpen(true)}
              onMouseLeave={() => setCatOpen(false)}
            >
              <button
                type="button"
                onClick={() => setCatOpen((v) => !v)}
                aria-expanded={catOpen}
                className="inline-flex h-10 items-center gap-1.5 whitespace-nowrap border-b-2 border-transparent px-2 text-xs font-bold text-white transition hover:border-brand-400 sm:px-2.5 sm:text-[13px]"
              >
                <Menu className="h-4 w-4" />
                <span className="hidden sm:inline">All Categories</span>
                <span className="sm:hidden">All</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform ${catOpen ? 'rotate-180' : ''}`}
                />
              </button>
              {catOpen && (
                <div className="absolute left-0 top-full z-50 pt-0.5">
                  <div className="w-64 rounded-lg border border-slate-200 bg-white p-2 text-navy-900 shadow-2xl">
                    <Link
                      to="/categories"
                      onClick={() => setCatOpen(false)}
                      className="mb-1 flex items-center justify-between rounded-md bg-brand-50 px-3 py-2 text-xs font-bold text-brand-700 hover:bg-brand-100"
                    >
                      <span>Browse All Categories</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </Link>
                    {categories.length === 0 ? (
                      <p className="px-3 py-2 text-xs text-slate-500">No categories yet</p>
                    ) : (
                      <div className="max-h-72 overflow-y-auto">
                        {categories.map((cat) => (
                          <div key={cat._id}>
                            <Link
                              to={`/category/${cat.slug}`}
                              onClick={() => setCatOpen(false)}
                              className="block rounded-md px-3 py-1.5 text-sm font-semibold text-navy-900 hover:bg-slate-100 hover:text-brand-700"
                            >
                              {cat.name}
                            </Link>
                            {(cat.children || []).map((child) => (
                              <Link
                                key={child._id}
                                to={`/category/${child.slug}`}
                                onClick={() => setCatOpen(false)}
                                className="block rounded-md py-1 pl-6 pr-3 text-xs text-slate-600 hover:bg-slate-50 hover:text-brand-700"
                              >
                                {child.name}
                              </Link>
                            ))}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </div>

            <span className="mx-1 h-4 w-px shrink-0 bg-white/20" />

            {/* Scrollable links with hidden scrollbar */}
            <div className="no-scrollbar flex min-w-0 flex-1 items-center gap-0.5 overflow-x-auto sm:gap-1">
              <NavLink to="/" end className={subBarLinkClass}>
                Home
              </NavLink>
              <NavLink
                to="/products?deals=true"
                className="inline-flex h-10 shrink-0 items-center gap-1 whitespace-nowrap border-b-2 border-transparent px-2.5 text-xs font-bold text-brand-400 transition hover:border-brand-400 sm:text-[13px]"
              >
                <Tag className="h-3.5 w-3.5" />
                Today&apos;s Deals
              </NavLink>
              <NavLink to="/products" className={subBarLinkClass}>
                All Products
              </NavLink>

              {categories.slice(0, 5).map((cat) => (
                <NavLink key={cat._id} to={`/category/${cat.slug}`} className={subBarLinkClass}>
                  {cat.name}
                </NavLink>
              ))}
            </div>
          </div>

          {/* Right-aligned subtle utility links (wide desktop only, zero crowding) */}
          <div className="hidden shrink-0 items-center gap-1 border-l border-white/15 pl-3 xl:flex">
            <NavLink to="/about" className={subBarLinkClass}>
              About
            </NavLink>
            <NavLink to="/contact" className={subBarLinkClass}>
              Contact
            </NavLink>
            <NavLink to="/faq" className={subBarLinkClass}>
              FAQ
            </NavLink>
          </div>
        </div>
      </div>

      {/* Mobile & Tablet Slide-Out Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true">
          <div
            className="fixed inset-0 bg-black/60"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex h-full w-80 max-w-[85vw] flex-col bg-white shadow-2xl">
            <div className="flex h-16 shrink-0 items-center justify-between bg-navy-900 px-4 text-white">
              <div className="flex min-w-0 items-center gap-2.5">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-brand-500 text-xs font-extrabold text-navy-900">
                  {isAuthenticated ? (user?.name || 'U').charAt(0).toUpperCase() : <User className="h-4 w-4" />}
                </span>
                <span className="truncate text-sm font-bold">
                  {isAuthenticated ? `Hello, ${user?.name}` : `Hello, Sign In`}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="rounded-md p-1.5 text-slate-300 hover:bg-navy-700 hover:text-white"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="shrink-0 border-b border-slate-200 bg-slate-50 p-3">
              <HeaderSearchBar onNavigate={() => setMobileOpen(false)} />
            </div>

            <nav className="flex-1 space-y-1 overflow-y-auto p-3" aria-label="Mobile navigation">
              <p className="px-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Shop By Department
              </p>
              <NavLink to="/" end onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Home</span>
              </NavLink>
              <Link
                to="/products?deals=true"
                onClick={() => setMobileOpen(false)}
                className="flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-bold text-brand-700 hover:bg-brand-50"
              >
                <Tag className="h-4 w-4" />
                <span>Today&apos;s Deals</span>
              </Link>
              <NavLink to="/products" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>All Products</span>
              </NavLink>

              <div>
                <button
                  type="button"
                  onClick={() => setMobileCatsOpen((v) => !v)}
                  aria-expanded={mobileCatsOpen}
                  className="flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-slate-800 hover:bg-slate-100"
                >
                  <span>Categories</span>
                  <ChevronDown
                    className={`h-4 w-4 text-slate-400 transition-transform ${
                      mobileCatsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {mobileCatsOpen && (
                  <div className="mt-1 space-y-0.5 pl-3">
                    {categories.map((cat) => (
                      <div key={cat._id}>
                        <Link
                          to={`/category/${cat.slug}`}
                          onClick={() => setMobileOpen(false)}
                          className="block rounded-lg px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-50 hover:text-brand-700"
                        >
                          {cat.name}
                        </Link>
                        {(cat.children || []).map((child) => (
                          <Link
                            key={child._id}
                            to={`/category/${child.slug}`}
                            onClick={() => setMobileOpen(false)}
                            className="block rounded-lg py-1 pl-6 pr-3 text-xs text-slate-500 hover:bg-slate-50 hover:text-brand-700"
                          >
                            {child.name}
                          </Link>
                        ))}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              <div className="my-2 border-t border-slate-100" />
              <p className="px-3 pt-1 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Help &amp; Settings
              </p>

              <NavLink to="/wishlist" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Wishlist</span>
                {wishlistCount > 0 && (
                  <span className="rounded-full bg-brand-500 px-2 py-0.5 text-[10px] font-bold text-navy-900">
                    {wishlistCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/about" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>About Us</span>
              </NavLink>
              <NavLink to="/contact" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>Contact Us</span>
              </NavLink>
              <NavLink to="/faq" onClick={() => setMobileOpen(false)} className={mobileLinkClass}>
                <span>FAQ</span>
              </NavLink>
            </nav>

            <div className="shrink-0 border-t border-slate-200 bg-slate-50 p-4">
              {isAuthenticated ? (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to={getDefaultDashboardPath(user?.role)}
                    onClick={() => setMobileOpen(false)}
                    className="btn-yellow py-2 text-xs"
                  >
                    Dashboard
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setMobileOpen(false);
                      logout();
                    }}
                    className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Sign Out
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="btn-yellow py-2 text-xs"
                  >
                    Sign In
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileOpen(false)}
                    className="btn-secondary py-2 text-xs"
                  >
                    Register
                  </Link>
                </div>
              )}
            </div>
          </aside>
        </div>
      )}
    </header>
  );
};
