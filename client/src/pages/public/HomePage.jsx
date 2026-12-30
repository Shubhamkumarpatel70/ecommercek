import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import {
  ArrowRight,
  Flame,
  FolderTree,
  Mail,
  ShieldCheck,
  Sparkles,
  Tag,
  TrendingUp,
} from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Spinner } from '../../components/common/Spinner';
import { publicService } from '../../services/publicService';
import { newsletterService } from '../../services/newsletterService';
import { getErrorMessage } from '../../services/api';

const MarketplaceSection = ({
  icon: Icon,
  badge,
  badgeClass = 'bg-brand-500 text-navy-900',
  title,
  subtitle,
  to,
  linkLabel = 'See all',
  children,
}) => (
  <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
    <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-card sm:p-6">
      <div className="mb-5 flex flex-col justify-between gap-2 border-b border-slate-100 pb-3 sm:flex-row sm:items-end">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="flex items-center gap-2 text-lg font-extrabold tracking-tight text-navy-900 sm:text-xl">
              {Icon && <Icon className="h-5 w-5 text-brand-600" />}
              {title}
            </h2>
            {badge && (
              <span className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide ${badgeClass}`}>
                {badge}
              </span>
            )}
          </div>
          {subtitle && <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">{subtitle}</p>}
        </div>
        {to && (
          <Link
            to={to}
            className="inline-flex shrink-0 items-center gap-1 text-xs font-bold text-brand-700 transition hover:text-brand-600 hover:underline sm:text-sm"
          >
            {linkLabel} <ArrowRight className="h-4 w-4" />
          </Link>
        )}
      </div>
      {children}
    </div>
  </section>
);

export const HomePage = () => {
  const [newsletterEmail, setNewsletterEmail] = useState('');
  const { data, isLoading, isError, refetch } = useQuery({
    queryKey: ['home-data'],
    queryFn: publicService.getHomeData,
  });

  const newsletterMutation = useMutation({
    mutationFn: (email) => newsletterService.subscribe(email),
    onSuccess: (res) => {
      toast.success(res?.message || 'Subscribed to deal alerts!');
      setNewsletterEmail('');
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Could not subscribe right now.')),
  });

  const handleNewsletterSubmit = (e) => {
    e.preventDefault();
    if (!newsletterEmail.trim()) return;
    newsletterMutation.mutate(newsletterEmail.trim());
  };

  const home = data?.data;
  const hero = home?.heroBanners?.[0] || null;
  const midBanner = home?.promoBanners?.[0] || null;
  const categories = home?.featuredCategories || [];
  const featuredProducts = home?.featuredProducts || [];
  const trendingProducts = home?.trendingProducts || [];
  const latestProducts = home?.latestProducts || [];
  const bestDeals = home?.bestDeals || [];
  const sections = home?.settings?.homepageSections || {};

  return (
    <PublicLayout>
      {isLoading ? (
        <div className="flex min-h-[60vh] items-center justify-center">
          <Spinner size="lg" label="Loading best deals..." />
        </div>
      ) : isError ? (
        <div className="mx-auto max-w-2xl px-4 py-20 text-center">
          <div className="card p-8">
            <p className="text-base font-medium text-red-600">
              Unable to load homepage content right now.
            </p>
            <button type="button" onClick={() => refetch()} className="btn-primary mt-4">
              Try Again
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-5 pb-12 sm:space-y-6">
          {/* Hero Banner — Full-bleed Amazon/Flipkart Style with bottom fade into canvas */}
          {sections.showHero !== false && (
            <section className="relative overflow-hidden bg-gradient-to-br from-navy-900 via-navy-800 to-navy-700 text-white">
              {hero?.image?.url && (
                <img
                  src={hero.image.url}
                  alt={hero.title}
                  className="absolute inset-0 h-full w-full object-cover opacity-35"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-r from-navy-950/90 via-navy-900/65 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-canvas to-transparent sm:h-28" />

              <div className="relative mx-auto max-w-7xl px-4 pb-20 pt-10 sm:px-6 sm:pb-28 sm:pt-16 lg:px-8">
                <div className="max-w-2xl">
                  <span className="inline-flex items-center gap-1.5 rounded bg-brand-500 px-2.5 py-1 text-[11px] font-extrabold uppercase tracking-wide text-navy-900">
                    <Sparkles className="h-3.5 w-3.5" />
                    Top Marketplace Deals
                  </span>
                  <h1 className="mt-3 text-2xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-5xl">
                    {hero?.title || 'Big Savings Across Top Online Marketplaces'}
                  </h1>
                  <p className="mt-3 text-sm text-slate-200 sm:text-base">
                    {hero?.subtitle ||
                      'Compare curated deals from Amazon, Flipkart, and trusted stores — save favorites and buy directly from official sellers.'}
                  </p>
                  <div className="mt-6 flex flex-wrap gap-3">
                    <Link
                      to={hero?.ctaUrl || '/products?deals=true'}
                      className="btn-yellow rounded-full px-6 py-2.5 text-sm font-bold"
                    >
                      {hero?.ctaText || "Shop Today's Deals"}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                    <Link
                      to="/categories"
                      className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-navy-900/50 px-6 py-2.5 text-sm font-semibold text-white backdrop-blur transition hover:bg-white/15"
                    >
                      Browse Categories
                    </Link>
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Overlapping Quick Category Cards (Iconic Amazon Homepage Grid) */}
          {sections.showFeaturedCategories !== false && categories.length > 0 && (
            <section
              className={`relative z-10 mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 ${
                sections.showHero !== false ? '-mt-14 sm:-mt-20' : 'pt-5'
              }`}
            >
              <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
                {categories.slice(0, 4).map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="group flex flex-col overflow-hidden rounded-lg border border-slate-200 bg-white p-3.5 shadow-card transition hover:border-brand-400 hover:shadow-card-hover sm:p-4"
                  >
                    <h3 className="mb-2.5 truncate text-sm font-extrabold text-navy-900 group-hover:text-brand-700 sm:text-base">
                      {cat.name}
                    </h3>
                    <div className="aspect-[16/11] w-full overflow-hidden rounded-md bg-slate-100">
                      {cat.image?.url ? (
                        <img
                          src={cat.image.url}
                          alt={cat.name}
                          loading="lazy"
                          className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                        />
                      ) : (
                        <div className="flex h-full items-center justify-center text-slate-300">
                          <FolderTree className="h-8 w-8" />
                        </div>
                      )}
                    </div>
                    <span className="mt-2.5 text-xs font-bold text-brand-700 group-hover:underline">
                      Shop now →
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* Value Trust Strip */}
          <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="grid grid-cols-2 gap-3 rounded-lg border border-slate-200 bg-white px-4 py-3 text-xs shadow-card md:grid-cols-4">
              <div className="flex items-center gap-2 font-semibold text-navy-900">
                <Tag className="h-4 w-4 shrink-0 text-deal-red" />
                <span>Curated Daily Deals</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-navy-900">
                <ShieldCheck className="h-4 w-4 shrink-0 text-deal-green" />
                <span>Verified Store Redirects</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-navy-900">
                <TrendingUp className="h-4 w-4 shrink-0 text-brand-600" />
                <span>Multi-Store Price Compare</span>
              </div>
              <div className="flex items-center gap-2 font-semibold text-navy-900">
                <Sparkles className="h-4 w-4 shrink-0 text-brand-500" />
                <span>Zero Extra Cost to You</span>
              </div>
            </div>
          </section>

          {/* Best Deals (Crimson Amazon/Flipkart Deal Badge) */}
          {sections.showBestDeals !== false && bestDeals.length > 0 && (
            <MarketplaceSection
              icon={Tag}
              badge="Limited Deals"
              badgeClass="bg-deal-red text-white"
              title="Today's Best Deals"
              subtitle="Top verified price drops across popular categories"
              to="/products?deals=true&sort=discount_desc"
              linkLabel="See all deals"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {bestDeals.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </MarketplaceSection>
          )}

          {/* Featured Products */}
          {sections.showFeaturedProducts !== false && featuredProducts.length > 0 && (
            <MarketplaceSection
              icon={Sparkles}
              badge="Editor's Picks"
              title="Featured Products"
              subtitle="Hand-picked top selections worth checking out"
              to="/products?featured=true"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {featuredProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </MarketplaceSection>
          )}

          {/* Promotional Mid Banner */}
          {sections.showPromoBanners !== false && midBanner && (
            <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
              <div className="relative overflow-hidden rounded-lg bg-navy-900 text-white shadow-card">
                {midBanner.image?.url && (
                  <img
                    src={midBanner.image.url}
                    alt={midBanner.title}
                    loading="lazy"
                    className="absolute inset-0 h-full w-full object-cover opacity-35"
                  />
                )}
                <div className="relative flex flex-col items-start justify-between gap-5 p-7 sm:flex-row sm:items-center sm:p-10">
                  <div className="max-w-xl">
                    <span className="inline-block rounded bg-brand-500 px-2 py-0.5 text-[10px] font-extrabold uppercase tracking-wider text-navy-900">
                      Featured Campaign
                    </span>
                    <h2 className="mt-2 text-2xl font-extrabold sm:text-3xl">{midBanner.title}</h2>
                    {midBanner.subtitle && (
                      <p className="mt-1.5 text-sm text-slate-200">{midBanner.subtitle}</p>
                    )}
                  </div>
                  <Link
                    to={midBanner.ctaUrl || '/products'}
                    className="btn-yellow shrink-0 rounded-full px-6 py-3 font-bold"
                  >
                    {midBanner.ctaText || 'Explore Now'}
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </section>
          )}

          {/* Trending Products */}
          {sections.showTrendingProducts !== false && trendingProducts.length > 0 && (
            <MarketplaceSection
              icon={TrendingUp}
              title="Trending Now"
              subtitle="Most clicked & viewed products by shoppers"
              to="/products?sort=most_clicked"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {trendingProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </MarketplaceSection>
          )}

          {/* Latest Additions */}
          {sections.showLatestProducts !== false && latestProducts.length > 0 && (
            <MarketplaceSection
              icon={Flame}
              title="New Arrivals"
              subtitle="Recently added offers across every category"
              to="/products?sort=latest"
            >
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {latestProducts.map((p) => (
                  <ProductCard key={p._id} product={p} />
                ))}
              </div>
            </MarketplaceSection>
          )}

          {/* Remaining Categories Row */}
          {sections.showFeaturedCategories !== false && categories.length > 4 && (
            <MarketplaceSection
              icon={FolderTree}
              title="More Categories"
              to="/categories"
              linkLabel="All categories"
            >
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {categories.slice(4).map((cat) => (
                  <Link
                    key={cat._id}
                    to={`/category/${cat.slug}`}
                    className="group overflow-hidden rounded-md border border-slate-200 p-3 text-center transition hover:border-brand-400"
                  >
                    <h3 className="truncate text-sm font-semibold text-navy-900 group-hover:text-brand-700">
                      {cat.name}
                    </h3>
                  </Link>
                ))}
              </div>
            </MarketplaceSection>
          )}

          {/* Empty Catalog Fallback */}
          {featuredProducts.length === 0 && latestProducts.length === 0 && (
            <section className="mx-auto max-w-3xl px-4 py-12 text-center">
              <div className="card p-10">
                <h2 className="text-xl font-bold text-navy-900">Catalog Coming Soon</h2>
                <p className="mt-2 text-sm text-slate-600">
                  No products are published yet. Administrators can add products in the dashboard or
                  run <code className="font-mono text-xs">npm run seed</code> to load sample data.
                </p>
              </div>
            </section>
          )}

          {/* Newsletter Signup Banner */}
          {sections.showNewsletter !== false && (
            <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
              <div className="rounded-lg bg-navy-800 px-6 py-8 text-white shadow-card sm:px-10">
                <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-center">
                  <div className="max-w-lg">
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-400">
                      <Mail className="h-3.5 w-3.5" />
                      Deal Alerts Newsletter
                    </span>
                    <h2 className="mt-1.5 text-xl font-extrabold tracking-tight sm:text-2xl">
                      Get the best price drops in your inbox
                    </h2>
                    <p className="mt-1 text-xs text-slate-300 sm:text-sm">
                      Join free for curated daily offers and trending deals.
                    </p>
                  </div>
                  <form
                    onSubmit={handleNewsletterSubmit}
                    className="flex w-full max-w-md flex-col gap-2.5 sm:flex-row"
                  >
                    <input
                      type="email"
                      value={newsletterEmail}
                      onChange={(e) => setNewsletterEmail(e.target.value)}
                      placeholder="Enter your email address"
                      required
                      className="flex-1 rounded-md border border-white/20 bg-white px-4 py-2.5 text-sm text-navy-900 placeholder:text-slate-500 focus:border-brand-500 focus:outline-none focus:ring-2 focus:ring-brand-500/40"
                    />
                    <button
                      type="submit"
                      disabled={newsletterMutation.isPending}
                      className="shrink-0 rounded-md bg-brand-500 px-5 py-2.5 text-sm font-bold text-navy-900 transition hover:bg-brand-400 disabled:opacity-60"
                    >
                      {newsletterMutation.isPending ? 'Subscribing...' : 'Subscribe'}
                    </button>
                  </form>
                </div>
              </div>
            </section>
          )}

          {/* Affiliate Transparency Bar */}
          <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
            <div className="rounded-lg border border-slate-200 bg-white px-5 py-3.5 text-center text-xs text-slate-600 shadow-card">
              {home?.settings?.affiliateDisclosure ||
                'Disclosure: As an affiliate discovery platform, we may earn a small commission when you purchase through links on our site at no extra cost to you. Prices and availability are managed by the external marketplace.'}
            </div>
          </section>
        </div>
      )}
    </PublicLayout>
  );
};
