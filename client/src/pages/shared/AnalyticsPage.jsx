import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BarChart3,
  Download,
  ExternalLink,
  Eye,
  Info,
  Link2,
  Monitor,
  MousePointerClick,
  Percent,
  RefreshCw,
  Search,
  Smartphone,
  Tablet,
  Users,
} from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { StatCard } from '../../components/dashboard/StatCard';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { analyticsService } from '../../services/analyticsService';
import { getErrorMessage } from '../../services/api';
import { formatCurrency, formatDateTime } from '../../utils/format';

const RANGE_OPTIONS = [
  { value: '7d', label: 'Last 7 days' },
  { value: '30d', label: 'Last 30 days' },
  { value: '90d', label: 'Last 90 days' },
  { value: '6m', label: 'Last 6 months' },
  { value: 'all', label: 'All time' },
];

const DEVICE_COLORS = {
  MOBILE: '#2563EB',
  DESKTOP: '#0F172A',
  TABLET: '#10B981',
  OTHER: '#94A3B8',
};

const formatDeltaLabel = (delta, rangeKey) => {
  if (rangeKey === 'all' || delta === null || delta === undefined) return 'All-time total';
  const sign = delta > 0 ? '+' : '';
  return `${sign}${delta}% vs previous period`;
};

const DeviceIcon = ({ device }) => {
  if (device === 'MOBILE') return <Smartphone className="h-3.5 w-3.5" />;
  if (device === 'TABLET') return <Tablet className="h-3.5 w-3.5" />;
  if (device === 'DESKTOP') return <Monitor className="h-3.5 w-3.5" />;
  return null;
};

export const AnalyticsPage = ({ navItems, badgeLabel = 'Super Admin', theme = 'super-admin' }) => {
  const [range, setRange] = useState('30d');
  const [marketplace, setMarketplace] = useState('ALL');
  const [category, setCategory] = useState('ALL');
  const [activeTab, setActiveTab] = useState('products');
  const [productSort, setProductSort] = useState('clicks');
  const [exportingType, setExportingType] = useState(null);

  // Recent clicks table filters
  const [clicksPage, setClicksPage] = useState(1);
  const [clicksDevice, setClicksDevice] = useState('ALL');
  const [clicksSearch, setClicksSearch] = useState('');

  const overviewQuery = useQuery({
    queryKey: ['analytics-overview', { range, marketplace, category }],
    queryFn: () =>
      analyticsService.getOverview({
        range,
        marketplace: marketplace !== 'ALL' ? marketplace : undefined,
        category: category !== 'ALL' ? category : undefined,
      }),
  });

  const clicksQuery = useQuery({
    queryKey: [
      'analytics-clicks',
      { range, marketplace, clicksDevice, clicksSearch, clicksPage },
    ],
    queryFn: () =>
      analyticsService.listClicks({
        range,
        page: clicksPage,
        limit: 15,
        marketplace: marketplace !== 'ALL' ? marketplace : undefined,
        device: clicksDevice !== 'ALL' ? clicksDevice : undefined,
        search: clicksSearch.trim() || undefined,
      }),
    enabled: activeTab === 'clicks',
  });

  const analytics = overviewQuery.data?.data;
  const stats = analytics?.stats || {};
  const marketplaces = analytics?.filters?.marketplaces || [];
  const categories = analytics?.filters?.categories || [];

  const sortedTopProducts = useMemo(() => {
    const items = [...(analytics?.topProducts || [])];
    if (productSort === 'views') {
      items.sort((a, b) => b.views - a.views || b.clicks - a.clicks);
    } else if (productSort === 'ctr') {
      items.sort((a, b) => b.ctr - a.ctr || b.clicks - a.clicks);
    } else {
      items.sort((a, b) => b.clicks - a.clicks || b.views - a.views);
    }
    return items;
  }, [analytics?.topProducts, productSort]);

  const nonZeroDevices = useMemo(
    () => (analytics?.byDevice || []).filter((d) => d.clicks > 0),
    [analytics?.byDevice]
  );

  const handleExport = async (type) => {
    try {
      setExportingType(type);
      await analyticsService.downloadCsv({ type, range, marketplace, category });
      toast.success(`Exported ${type} CSV report`);
    } catch (err) {
      toast.error(getErrorMessage(err, 'Failed to export CSV report'));
    } finally {
      setExportingType(null);
    }
  };

  const handleRefresh = () => {
    overviewQuery.refetch();
    if (activeTab === 'clicks') clicksQuery.refetch();
  };

  return (
    <DashboardLayout
      title="Analytics & Click Tracking"
      subtitle="Product views, outbound affiliate clicks, marketplace share, and device insights"
      badgeLabel={badgeLabel}
      navItems={navItems}
      theme={theme}
    >
      <div className="space-y-6">
        {/* Disclosure Banner */}
        <div className="flex items-start gap-3 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-3 text-xs text-blue-900">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <p>
            <strong>Measurement note:</strong> Affiliate clicks count verified outbound redirects
            through <code className="rounded bg-blue-100 px-1 py-0.5 font-mono">/go/:linkId</code>.
            Clicks indicate shopping intent, not confirmed marketplace sales or commissions.
            Obvious crawlers and bots are excluded automatically.
          </p>
        </div>

        {/* Filter & Export Toolbar */}
        <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-2.5">
            <select
              value={range}
              onChange={(e) => {
                setRange(e.target.value);
                setClicksPage(1);
              }}
              className="input-field w-40 py-2 text-xs"
              aria-label="Date range"
            >
              {RANGE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>

            <select
              value={marketplace}
              onChange={(e) => {
                setMarketplace(e.target.value);
                setClicksPage(1);
              }}
              className="input-field w-44 py-2 text-xs"
              aria-label="Marketplace filter"
            >
              <option value="ALL">All marketplaces</option>
              {marketplaces.map((mp) => (
                <option key={mp} value={mp}>
                  {mp}
                </option>
              ))}
            </select>

            <select
              value={category}
              onChange={(e) => {
                setCategory(e.target.value);
                setClicksPage(1);
              }}
              className="input-field w-44 py-2 text-xs"
              aria-label="Category filter"
            >
              <option value="ALL">All categories</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={overviewQuery.isFetching}
              className="btn-secondary py-2 text-xs"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${overviewQuery.isFetching ? 'animate-spin' : ''}`}
              />
              Refresh
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {['products', 'marketplaces', 'clicks'].map((type) => (
              <button
                key={type}
                type="button"
                disabled={exportingType !== null}
                onClick={() => handleExport(type)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:opacity-50"
              >
                <Download className="h-3.5 w-3.5" />
                {exportingType === type
                  ? 'Exporting...'
                  : `${type.charAt(0).toUpperCase()}${type.slice(1)} CSV`}
              </button>
            ))}
          </div>
        </div>

        {overviewQuery.isLoading ? (
          <div className="flex h-72 items-center justify-center">
            <Spinner size="lg" label="Loading analytics data..." />
          </div>
        ) : overviewQuery.isError ? (
          <div className="card p-8 text-center">
            <p className="text-sm font-medium text-red-600">
              {getErrorMessage(overviewQuery.error, 'Failed to load analytics.')}
            </p>
            <button type="button" onClick={handleRefresh} className="btn-primary mt-4 py-2">
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* KPI Summary Row */}
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <StatCard
                icon={Eye}
                label="Product Views"
                value={(stats.totalViews ?? 0).toLocaleString()}
                sublabel={formatDeltaLabel(stats.viewsDelta, range)}
                tone="navy"
              />
              <StatCard
                icon={MousePointerClick}
                label="Affiliate Clicks"
                value={(stats.totalClicks ?? 0).toLocaleString()}
                sublabel={formatDeltaLabel(stats.clicksDelta, range)}
                tone="blue"
              />
              <StatCard
                icon={Percent}
                label="Click-Through Rate"
                value={`${stats.ctr ?? 0}%`}
                sublabel="Clicks / product views"
                tone="green"
              />
              <StatCard
                icon={Link2}
                label="Active Links"
                value={(stats.activeLinks ?? 0).toLocaleString()}
                sublabel={`Across ${stats.trackedProducts ?? 0} published products`}
                tone="purple"
              />
              <StatCard
                icon={Users}
                label="Unique Sessions"
                value={(stats.uniqueSessions ?? 0).toLocaleString()}
                sublabel="Anonymous session IDs"
                tone="amber"
              />
            </div>

            {/* Trend & Device Charts */}
            <div className="grid gap-6 lg:grid-cols-3">
              <div className="card p-5 lg:col-span-2">
                <div className="mb-4 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-semibold text-navy-900">Views &amp; Clicks Trend</h2>
                    <p className="text-xs text-slate-500">
                      {analytics?.range?.label} ({analytics?.range?.granularity}ly aggregation)
                    </p>
                  </div>
                </div>
                <div className="h-72 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={analytics?.timeline || []}>
                      <defs>
                        <linearGradient id="viewsFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#0F172A" stopOpacity={0.18} />
                          <stop offset="95%" stopColor="#0F172A" stopOpacity={0.01} />
                        </linearGradient>
                        <linearGradient id="clicksFill" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="5%" stopColor="#2563EB" stopOpacity={0.25} />
                          <stop offset="95%" stopColor="#2563EB" stopOpacity={0.02} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                      <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#64748B' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                      <Tooltip />
                      <Legend wrapperStyle={{ fontSize: 12 }} />
                      <Area
                        type="monotone"
                        dataKey="views"
                        name="Views"
                        stroke="#0F172A"
                        strokeWidth={2}
                        fill="url(#viewsFill)"
                      />
                      <Area
                        type="monotone"
                        dataKey="clicks"
                        name="Affiliate Clicks"
                        stroke="#2563EB"
                        strokeWidth={2}
                        fill="url(#clicksFill)"
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="card p-5">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-navy-900">Device Breakdown</h2>
                  <p className="text-xs text-slate-500">Outbound clicks by device type</p>
                </div>
                {nonZeroDevices.length === 0 ? (
                  <div className="flex h-60 items-center justify-center">
                    <EmptyState
                      icon={Smartphone}
                      title="No click events yet"
                      description="Device shares appear once affiliate links receive clicks."
                    />
                  </div>
                ) : (
                  <>
                    <div className="h-48 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={nonZeroDevices}
                            dataKey="clicks"
                            nameKey="device"
                            cx="50%"
                            cy="50%"
                            innerRadius={48}
                            outerRadius={76}
                            paddingAngle={3}
                          >
                            {nonZeroDevices.map((entry) => (
                              <Cell
                                key={entry.device}
                                fill={DEVICE_COLORS[entry.device] || DEVICE_COLORS.OTHER}
                              />
                            ))}
                          </Pie>
                          <Tooltip />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="mt-3 space-y-2">
                      {(analytics?.byDevice || []).map((entry) => (
                        <div
                          key={entry.device}
                          className="flex items-center justify-between text-xs"
                        >
                          <span className="flex items-center gap-2 font-medium text-slate-700">
                            <span
                              className="h-2.5 w-2.5 rounded-full"
                              style={{
                                backgroundColor:
                                  DEVICE_COLORS[entry.device] || DEVICE_COLORS.OTHER,
                              }}
                            />
                            {entry.device}
                          </span>
                          <span className="text-slate-500">
                            <strong className="text-navy-900">{entry.clicks}</strong> ({entry.share}
                            %)
                          </span>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>

            {/* Marketplace & Category Charts */}
            <div className="grid gap-6 lg:grid-cols-2">
              <div className="card p-5">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-navy-900">Clicks by Marketplace</h2>
                  <p className="text-xs text-slate-500">Distribution of outbound redirects</p>
                </div>
                {(analytics?.byMarketplace || []).length === 0 ? (
                  <div className="flex h-56 items-center justify-center">
                    <EmptyState
                      icon={BarChart3}
                      title="No marketplace data"
                      description="Add affiliate links to see marketplace performance."
                    />
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.byMarketplace} layout="vertical" margin={{ left: 16 }}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis type="number" allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis
                          type="category"
                          dataKey="marketplaceName"
                          width={96}
                          tick={{ fontSize: 11, fill: '#334155' }}
                        />
                        <Tooltip />
                        <Bar dataKey="clicks" name="Clicks" fill="#2563EB" radius={[0, 4, 4, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>

              <div className="card p-5">
                <div className="mb-4">
                  <h2 className="text-sm font-semibold text-navy-900">Category Performance</h2>
                  <p className="text-xs text-slate-500">Views vs outbound affiliate clicks</p>
                </div>
                {(analytics?.byCategory || []).length === 0 ? (
                  <div className="flex h-56 items-center justify-center">
                    <EmptyState
                      icon={BarChart3}
                      title="No category data"
                      description="Category metrics populate once products are viewed or clicked."
                    />
                  </div>
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={analytics.byCategory}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                        <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#64748B' }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#64748B' }} />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: 12 }} />
                        <Bar dataKey="views" name="Views" fill="#0F172A" radius={[4, 4, 0, 0]} />
                        <Bar dataKey="clicks" name="Clicks" fill="#2563EB" radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </div>
            </div>

            {/* Detailed Tabbed Reports */}
            <div className="card overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 pt-3">
                <div className="flex gap-5">
                  {[
                    { id: 'products', label: 'Top Products' },
                    { id: 'segments', label: 'Marketplaces & Brands' },
                    { id: 'clicks', label: 'Recent Click Log' },
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveTab(tab.id)}
                      className={`border-b-2 pb-3 text-sm font-semibold transition ${
                        activeTab === tab.id
                          ? 'border-brand-600 text-brand-700'
                          : 'border-transparent text-slate-500 hover:text-navy-900'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                {activeTab === 'products' && (
                  <div className="flex items-center gap-2 pb-2">
                    <span className="text-xs text-slate-500">Sort by:</span>
                    <select
                      value={productSort}
                      onChange={(e) => setProductSort(e.target.value)}
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700"
                    >
                      <option value="clicks">Clicks</option>
                      <option value="views">Views</option>
                      <option value="ctr">CTR %</option>
                    </select>
                  </div>
                )}
              </div>

              {activeTab === 'products' && (
                sortedTopProducts.length === 0 ? (
                  <div className="p-6">
                    <EmptyState
                      icon={BarChart3}
                      title="No products match these filters"
                      description="Try widening the date range or resetting category/marketplace filters."
                    />
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                        <tr>
                          <th className="px-5 py-3">Product</th>
                          <th className="px-5 py-3">Category</th>
                          <th className="px-5 py-3">Primary Store</th>
                          <th className="px-5 py-3 text-right">Price</th>
                          <th className="px-5 py-3 text-right">Views</th>
                          <th className="px-5 py-3 text-right">Clicks</th>
                          <th className="px-5 py-3 text-right">CTR</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {sortedTopProducts.map((p) => (
                          <tr key={p._id} className="hover:bg-slate-50/70">
                            <td className="px-5 py-3">
                              <div className="flex items-center gap-3">
                                {p.image ? (
                                  <img
                                    src={p.image}
                                    alt={p.title}
                                    className="h-9 w-9 shrink-0 rounded-lg border border-slate-200 object-cover"
                                  />
                                ) : (
                                  <div className="h-9 w-9 shrink-0 rounded-lg bg-slate-100" />
                                )}
                                <div className="min-w-0">
                                  <Link
                                    to={`/product/${p.slug}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex max-w-[260px] items-center gap-1 font-medium text-navy-900 hover:text-brand-600"
                                  >
                                    <span className="truncate">{p.title}</span>
                                    <ExternalLink className="h-3 w-3 shrink-0 text-slate-400" />
                                  </Link>
                                  <p className="text-xs text-slate-500">{p.brand}</p>
                                </div>
                              </div>
                            </td>
                            <td className="px-5 py-3 text-xs text-slate-600">{p.category}</td>
                            <td className="px-5 py-3">
                              <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                                {p.primaryMarketplace}
                              </span>
                            </td>
                            <td className="px-5 py-3 text-right text-xs text-slate-600">
                              {formatCurrency(p.currentPrice, p.currency)}
                            </td>
                            <td className="px-5 py-3 text-right text-slate-700">
                              {p.views.toLocaleString()}
                            </td>
                            <td className="px-5 py-3 text-right font-semibold text-brand-700">
                              {p.clicks.toLocaleString()}
                            </td>
                            <td className="px-5 py-3 text-right text-xs font-semibold text-emerald-700">
                              {p.ctr}%
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )
              )}

              {activeTab === 'segments' && (
                <div className="grid gap-6 p-5 lg:grid-cols-2">
                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Marketplace Breakdown
                    </h3>
                    {(analytics?.byMarketplace || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No marketplace data available.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Marketplace</th>
                              <th className="px-4 py-2.5 text-right">Links</th>
                              <th className="px-4 py-2.5 text-right">Clicks</th>
                              <th className="px-4 py-2.5 text-right">Share</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {analytics.byMarketplace.map((mp) => (
                              <tr key={mp.marketplaceName}>
                                <td className="px-4 py-2.5 font-medium text-navy-900">
                                  {mp.marketplaceName}
                                </td>
                                <td className="px-4 py-2.5 text-right text-slate-600">
                                  {mp.activeLinks}
                                </td>
                                <td className="px-4 py-2.5 text-right font-semibold text-brand-700">
                                  {mp.clicks}
                                </td>
                                <td className="px-4 py-2.5 text-right text-slate-600">
                                  <div className="flex items-center justify-end gap-2">
                                    <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-100">
                                      <div
                                        className="h-full rounded-full bg-brand-600"
                                        style={{ width: `${Math.min(100, mp.share)}%` }}
                                      />
                                    </div>
                                    <span className="w-10 text-right">{mp.share}%</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>

                  <div>
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Top Brands
                    </h3>
                    {(analytics?.byBrand || []).length === 0 ? (
                      <p className="text-xs text-slate-500">No brand data available.</p>
                    ) : (
                      <div className="overflow-x-auto rounded-lg border border-slate-200">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 uppercase text-slate-500">
                            <tr>
                              <th className="px-4 py-2.5">Brand</th>
                              <th className="px-4 py-2.5 text-right">Products</th>
                              <th className="px-4 py-2.5 text-right">Views</th>
                              <th className="px-4 py-2.5 text-right">Clicks</th>
                              <th className="px-4 py-2.5 text-right">CTR</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {analytics.byBrand.map((b) => (
                              <tr key={b.id}>
                                <td className="px-4 py-2.5 font-medium text-navy-900">{b.name}</td>
                                <td className="px-4 py-2.5 text-right text-slate-600">
                                  {b.productCount}
                                </td>
                                <td className="px-4 py-2.5 text-right text-slate-600">{b.views}</td>
                                <td className="px-4 py-2.5 text-right font-semibold text-brand-700">
                                  {b.clicks}
                                </td>
                                <td className="px-4 py-2.5 text-right font-medium text-emerald-700">
                                  {b.ctr}%
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                </div>
              )}

              {activeTab === 'clicks' && (
                <div>
                  <div className="flex flex-col gap-3 border-b border-slate-100 bg-slate-50/50 px-5 py-3 sm:flex-row sm:items-center">
                    <div className="relative flex-1 sm:max-w-xs">
                      <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
                      <input
                        type="text"
                        value={clicksSearch}
                        onChange={(e) => {
                          setClicksSearch(e.target.value);
                          setClicksPage(1);
                        }}
                        placeholder="Search product, store, or referrer..."
                        className="input-field py-1.5 pl-8 text-xs"
                      />
                    </div>
                    <select
                      value={clicksDevice}
                      onChange={(e) => {
                        setClicksDevice(e.target.value);
                        setClicksPage(1);
                      }}
                      className="input-field w-full py-1.5 text-xs sm:w-40"
                    >
                      <option value="ALL">All devices</option>
                      <option value="DESKTOP">Desktop</option>
                      <option value="MOBILE">Mobile</option>
                      <option value="TABLET">Tablet</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  {clicksQuery.isLoading ? (
                    <div className="flex h-48 items-center justify-center">
                      <Spinner size="md" label="Loading click events..." />
                    </div>
                  ) : (clicksQuery.data?.data?.clicks || []).length === 0 ? (
                    <div className="p-6">
                      <EmptyState
                        icon={MousePointerClick}
                        title="No outbound clicks recorded"
                        description="Clicks will appear here as shoppers follow affiliate links."
                      />
                    </div>
                  ) : (
                    <>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 uppercase text-slate-500">
                            <tr>
                              <th className="px-5 py-3">Timestamp</th>
                              <th className="px-5 py-3">Product</th>
                              <th className="px-5 py-3">Marketplace</th>
                              <th className="px-5 py-3">Device</th>
                              <th className="px-5 py-3">Referrer</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100">
                            {clicksQuery.data.data.clicks.map((c) => (
                              <tr key={c._id} className="hover:bg-slate-50/70">
                                <td className="whitespace-nowrap px-5 py-3 text-slate-500">
                                  {formatDateTime(c.clickedAt)}
                                </td>
                                <td className="max-w-[260px] truncate px-5 py-3 font-medium text-navy-900">
                                  {c.productSlug ? (
                                    <Link
                                      to={`/product/${c.productSlug}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="hover:text-brand-600"
                                    >
                                      {c.productTitle}
                                    </Link>
                                  ) : (
                                    c.productTitle
                                  )}
                                </td>
                                <td className="px-5 py-3">
                                  <span className="rounded-full bg-brand-50 px-2.5 py-0.5 font-medium text-brand-700">
                                    {c.marketplaceName}
                                  </span>
                                </td>
                                <td className="px-5 py-3">
                                  <span className="inline-flex items-center gap-1.5 text-slate-600">
                                    <DeviceIcon device={c.deviceCategory} />
                                    {c.deviceCategory}
                                  </span>
                                </td>
                                <td className="px-5 py-3 text-slate-500">{c.referrerHost}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                      <Pagination meta={clicksQuery.data?.meta} onPageChange={setClicksPage} />
                    </>
                  )}
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </DashboardLayout>
  );
};
