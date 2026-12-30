import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronUp, Mail, MapPin, Phone, ShoppingBag } from 'lucide-react';
import { categoryService } from '../../services/categoryService';
import { APP_NAME } from '../../utils/constants';

export const Footer = ({ siteSettings = null }) => {
  const { data: catData } = useQuery({
    queryKey: ['categories-public', 'parents'],
    queryFn: () => categoryService.list({ parentOnly: true }),
    staleTime: 5 * 60 * 1000,
  });

  const categories = (catData?.data?.categories || []).slice(0, 6);
  const siteName = siteSettings?.siteName || APP_NAME;
  const aboutText =
    siteSettings?.footerContent?.aboutText ||
    'We help shoppers discover products from trusted online marketplaces. Actual purchases and payments happen securely on the external destination store.';
  const copyright = siteSettings?.footerContent?.copyrightText || 'All rights reserved.';
  const social = siteSettings?.socialLinks || {};

  return (
    <footer className="mt-8 text-slate-300">
      {/* Iconic Amazon "Back to top" bar */}
      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className="flex w-full items-center justify-center gap-1.5 bg-navy-700 py-3 text-xs font-semibold text-white transition hover:bg-navy-800"
      >
        <ChevronUp className="h-4 w-4" />
        Back to top
      </button>

      {/* Main Footer Columns (#232F3E) */}
      <div className="bg-navy-800">
        <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
          <div className="grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {/* Brand & About */}
            <div className="space-y-3">
              <Link to="/" className="flex items-center gap-2 text-white">
                <span className="flex h-9 w-9 items-center justify-center rounded-md bg-brand-500 text-navy-900">
                  <ShoppingBag className="h-5 w-5" />
                </span>
                <span className="text-lg font-extrabold tracking-tight">{siteName}</span>
              </Link>
              <p className="text-xs leading-relaxed text-slate-300">{aboutText}</p>
              <div className="flex flex-wrap gap-3 pt-1 text-xs">
                {Object.entries(social)
                  .filter(([, url]) => Boolean(url))
                  .map(([name, url]) => (
                    <a
                      key={name}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="capitalize text-slate-300 transition hover:text-brand-400"
                    >
                      {name}
                    </a>
                  ))}
              </div>
            </div>

            {/* Quick Links */}
            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
                Quick Links
              </h3>
              <ul className="space-y-2 text-sm">
                <li><Link to="/" className="hover:text-brand-400 hover:underline">Home</Link></li>
                <li><Link to="/products?deals=true" className="hover:text-brand-400 hover:underline">Today&apos;s Deals</Link></li>
                <li><Link to="/products" className="hover:text-brand-400 hover:underline">All Products</Link></li>
                <li><Link to="/categories" className="hover:text-brand-400 hover:underline">Categories</Link></li>
                <li><Link to="/about" className="hover:text-brand-400 hover:underline">About Us</Link></li>
                <li><Link to="/faq" className="hover:text-brand-400 hover:underline">FAQ</Link></li>
                <li><Link to="/contact" className="hover:text-brand-400 hover:underline">Contact Us</Link></li>
              </ul>
            </div>

            {/* Categories */}
            <div>
              <h3 className="mb-3 text-xs font-bold uppercase tracking-wider text-white">
                Shop Departments
              </h3>
              <ul className="space-y-2 text-sm">
                {categories.length === 0 ? (
                  <li className="text-xs text-slate-400">Explore our growing catalog</li>
                ) : (
                  categories.map((c) => (
                    <li key={c._id}>
                      <Link to={`/category/${c.slug}`} className="hover:text-brand-400 hover:underline">
                        {c.name}
                      </Link>
                    </li>
                  ))
                )}
              </ul>
            </div>

            {/* Contact & Legal */}
            <div className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-white">
                Contact &amp; Policies
              </h3>
              <ul className="space-y-2 text-xs text-slate-300">
                {siteSettings?.contactEmail && (
                  <li className="flex items-center gap-2">
                    <Mail className="h-3.5 w-3.5 text-brand-400" />
                    <span>{siteSettings.contactEmail}</span>
                  </li>
                )}
                {siteSettings?.contactPhone && (
                  <li className="flex items-center gap-2">
                    <Phone className="h-3.5 w-3.5 text-brand-400" />
                    <span>{siteSettings.contactPhone}</span>
                  </li>
                )}
                {siteSettings?.contactAddress && (
                  <li className="flex items-start gap-2">
                    <MapPin className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-400" />
                    <span>{siteSettings.contactAddress}</span>
                  </li>
                )}
              </ul>
              <div className="flex flex-wrap gap-x-4 gap-y-1 pt-2 text-xs">
                <Link to="/privacy-policy" className="hover:text-brand-400 hover:underline">Privacy Policy</Link>
                <Link to="/terms-and-conditions" className="hover:text-brand-400 hover:underline">Terms</Link>
                <Link to="/affiliate-disclosure" className="hover:text-brand-400 hover:underline">Affiliate Disclosure</Link>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Bottom Legal Bar (#131921) */}
      <div className="bg-navy-900">
        <div className="mx-auto max-w-7xl px-4 py-5 text-center text-xs text-slate-400 sm:flex sm:items-center sm:justify-between sm:px-6 sm:text-left lg:px-8">
          <p>
            © {new Date().getFullYear()} {siteName}. {copyright}
          </p>
          <p className="mt-2 sm:mt-0">
            Affiliate links redirect securely to verified external marketplaces.
          </p>
        </div>
      </div>
    </footer>
  );
};
