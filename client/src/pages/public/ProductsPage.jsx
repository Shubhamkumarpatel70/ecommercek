import { useMemo, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Filter, Package, Search, X } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { ProductCard } from '../../components/products/ProductCard';
import { Pagination } from '../../components/common/Pagination';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { publicService } from '../../services/publicService';
import { categoryService } from '../../services/categoryService';
import { brandService } from '../../services/brandService';

export const ProductsPage = ({ mode = 'all' }) => {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  const page = Number(searchParams.get('page')) || 1;
  const search = searchParams.get('search') || searchParams.get('q') || '';
  const sort = searchParams.get('sort') || 'latest';
  const category = mode === 'category' ? slug : searchParams.get('category') || '';
  const brand = mode === 'brand' ? slug : searchParams.get('brand') || '';
  const minPrice = searchParams.get('minPrice') || '';
  const maxPrice = searchParams.get('maxPrice') || '';
  const minDiscount = searchParams.get('minDiscount') || '';
  const marketplace = searchParams.get('marketplace') || '';
  const dealsOnly = searchParams.get('deals') === 'true';
  const featuredOnly = searchParams.get('featured') === 'true';

  const updateParam = (key, value) => {
    const next = new URLSearchParams(searchParams);
    if (!value || value === 'ALL') next.delete(key);
    else next.set(key, String(value));
    if (key !== 'page') next.delete('page');
    setSearchParams(next);
  };

  const clearFilters = () => {
    setSearchParams({});
  };

  const { data: catData } = useQuery({
    queryKey: ['categories-public', 'flat'],
    queryFn: () => categoryService.list(),
    staleTime: 5 * 60 * 1000,
  });

  const { data: brandData } = useQuery({
    queryKey: ['brands-public'],
    queryFn: () => brandService.list(),
    staleTime: 5 * 60 * 1000,
  });

  const queryParams = useMemo(
    () => ({
      page,
      limit: 12,
      sort,
      search: search || undefined,
      category: category || undefined,
      brand: brand || undefined,
      minPrice: minPrice || undefined,
      maxPrice: maxPrice || undefined,
      minDiscount: minDiscount || undefined,
      marketplace: marketplace || undefined,
      deals: dealsOnly ? 'true' : undefined,
      featured: featuredOnly ? 'true' : undefined,
    }),
    [page, sort, search, category, brand, minPrice, maxPrice, minDiscount, marketplace, dealsOnly, featuredOnly]
  );

  const { data, isLoading } = useQuery({
    queryKey: ['public-products', queryParams],
    queryFn: () => publicService.listProducts(queryParams),
  });

  const products = data?.data?.products || [];
  const marketplaces = data?.data?.marketplaces || [];
  const meta = data?.meta;
  const categories = catData?.data?.categories || [];
  const brands = brandData?.data?.brands || [];

  const activeCategory = categories.find((c) => c.slug === category);
  const activeBrand = brands.find((b) => b.slug === brand);

  const pageHeading =
    mode === 'category'
      ? activeCategory?.name || slug?.replace(/-/g, ' ')
      : mode === 'brand'
        ? activeBrand?.name || slug?.replace(/-/g, ' ')
        : search
          ? `Search results for "${search}"`
          : dealsOnly
            ? 'Best Deals'
            : featuredOnly
              ? 'Featured Products'
              : 'All Products';

  const renderFilters = () => (
    <div className="space-y-5">
      <div>
        <label className="label-text text-xs uppercase tracking-wide text-slate-500">Search</label>
        <div className="relative">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="search"
            className="input-field py-2 pl-9 text-xs"
            value={search}
            onChange={(e) => updateParam('search', e.target.value)}
            placeholder="Keyword, brand, tag..."
          />
        </div>
      </div>

      {mode !== 'category' && (
        <div>
          <label className="label-text text-xs uppercase tracking-wide text-slate-500">Category</label>
          <select
            className="input-field py-2 text-xs"
            value={category || 'ALL'}
            onChange={(e) => updateParam('category', e.target.value)}
          >
            <option value="ALL">All Categories</option>
            {categories.map((c) => (
              <option key={c._id} value={c.slug}>
                {c.parentCategory ? `— ${c.name}` : c.name}
              </option>
            ))}
          </select>
        </div>
      )}

      {mode !== 'brand' && (
        <div>
          <label className="label-text text-xs uppercase tracking-wide text-slate-500">Brand</label>
          <select
            className="input-field py-2 text-xs"
            value={brand || 'ALL'}
            onChange={(e) => updateParam('brand', e.target.value)}
          >
            <option value="ALL">All Brands</option>
            {brands.map((b) => (
              <option key={b._id} value={b.slug}>
                {b.name}
              </option>
            ))}
          </select>
        </div>
      )}

      <div>
        <label className="label-text text-xs uppercase tracking-wide text-slate-500">Marketplace</label>
        <select
          className="input-field py-2 text-xs"
          value={marketplace || 'ALL'}
          onChange={(e) => updateParam('marketplace', e.target.value)}
        >
          <option value="ALL">All Marketplaces</option>
          {marketplaces.map((m) => (
            <option key={m} value={m}>
              {m}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label className="label-text text-xs uppercase tracking-wide text-slate-500">Price Range</label>
        <div className="grid grid-cols-2 gap-2">
          <input
            type="number"
            min="0"
            placeholder="Min"
            value={minPrice}
            onChange={(e) => updateParam('minPrice', e.target.value)}
            className="input-field py-2 text-xs"
          />
          <input
            type="number"
            min="0"
            placeholder="Max"
            value={maxPrice}
            onChange={(e) => updateParam('maxPrice', e.target.value)}
            className="input-field py-2 text-xs"
          />
        </div>
      </div>

      <div>
        <label className="label-text text-xs uppercase tracking-wide text-slate-500">Min Discount</label>
        <select
          className="input-field py-2 text-xs"
          value={minDiscount || 'ALL'}
          onChange={(e) => updateParam('minDiscount', e.target.value)}
        >
          <option value="ALL">Any Discount</option>
          <option value="10">10% or more</option>
          <option value="20">20% or more</option>
          <option value="30">30% or more</option>
          <option value="50">50% or more</option>
        </select>
      </div>

      <button type="button" onClick={clearFilters} className="btn-secondary w-full py-2 text-xs">
        Clear All Filters
      </button>
    </div>
  );

  return (
    <PublicLayout>
      <div className="border-b border-slate-200 bg-white py-5">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-2 text-xs text-slate-500">
            <Link to="/" className="hover:text-brand-600">Home</Link> /{' '}
            <span className="font-medium capitalize text-navy-900">{pageHeading}</span>
          </nav>
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <h1 className="text-2xl font-bold capitalize tracking-tight text-navy-900 sm:text-3xl">
                {pageHeading}
              </h1>
              {meta && (
                <p className="mt-1 text-xs text-slate-500">
                  {meta.total} {meta.total === 1 ? 'product' : 'products'} found
                </p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="btn-secondary py-2 text-xs lg:hidden"
              >
                <Filter className="h-3.5 w-3.5" />
                Filters
              </button>
              <select
                value={sort}
                onChange={(e) => updateParam('sort', e.target.value)}
                className="input-field w-auto py-2 text-xs font-medium"
                aria-label="Sort products"
              >
                <option value="latest">Latest</option>
                <option value="price_asc">Price: Low to High</option>
                <option value="price_desc">Price: High to Low</option>
                <option value="discount_desc">Highest Discount</option>
                <option value="most_viewed">Most Viewed</option>
                <option value="most_clicked">Most Clicked</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block">
            <div className="card sticky top-20 p-5">{renderFilters()}</div>
          </aside>

          {/* Results Grid */}
          <div>
            {isLoading ? (
              <div className="flex h-64 items-center justify-center">
                <Spinner size="lg" label="Loading products..." />
              </div>
            ) : products.length === 0 ? (
              <EmptyState
                icon={Package}
                title="No matching products found"
                description="Try adjusting your search keywords, price range, or filters."
                action={
                  <button type="button" onClick={clearFilters} className="btn-primary py-2 text-xs">
                    Reset Filters
                  </button>
                }
              />
            ) : (
              <div className="space-y-6">
                <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
                  {products.map((p) => (
                    <ProductCard key={p._id} product={p} />
                  ))}
                </div>
                <div className="card overflow-hidden">
                  <Pagination meta={meta} onPageChange={(next) => updateParam('page', next)} />
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Filters Drawer */}
      {mobileFiltersOpen && (
        <div className="fixed inset-0 z-50 flex justify-end lg:hidden">
          <div className="fixed inset-0 bg-navy-950/50" onClick={() => setMobileFiltersOpen(false)} />
          <div className="relative z-10 flex w-80 max-w-[90vw] flex-col bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <h2 className="text-sm font-bold text-navy-900">Filter Products</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-5">{renderFilters()}</div>
          </div>
        </div>
      )}
    </PublicLayout>
  );
};
