import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Clock, Search, Trash2, X } from 'lucide-react';
import { publicService } from '../../services/publicService';
import { formatCurrency } from '../../utils/format';

const HISTORY_KEY = 'findwise_search_history';

const readHistory = () => {
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.slice(0, 8) : [];
  } catch {
    return [];
  }
};

const saveHistoryTerm = (term) => {
  const clean = term.trim();
  if (clean.length < 2) return readHistory();
  const next = [clean, ...readHistory().filter((t) => t.toLowerCase() !== clean.toLowerCase())].slice(0, 8);
  try {
    localStorage.setItem(HISTORY_KEY, JSON.stringify(next));
  } catch {
    // ignore
  }
  return next;
};

export const HeaderSearchBar = ({ onNavigate = null, className = '', autoFocus = false }) => {
  const navigate = useNavigate();
  const wrapperRef = useRef(null);
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState({ products: [], categories: [], brands: [] });
  const [history, setHistory] = useState(() => readHistory());

  useEffect(() => {
    const onOutside = (e) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setSuggestions({ products: [], categories: [], brands: [] });
      setLoading(false);
      return undefined;
    }

    setLoading(true);
    const timer = setTimeout(async () => {
      try {
        const res = await publicService.searchSuggestions(trimmed);
        setSuggestions(res.data || { products: [], categories: [], brands: [] });
      } catch {
        setSuggestions({ products: [], categories: [], brands: [] });
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [query]);

  const executeSearch = (term) => {
    const trimmed = String(term || '').trim();
    if (!trimmed) {
      navigate('/products');
    } else {
      setHistory(saveHistoryTerm(trimmed));
      navigate(`/products?search=${encodeURIComponent(trimmed)}`);
    }
    setOpen(false);
    if (onNavigate) onNavigate();
  };

  const clearHistory = () => {
    localStorage.removeItem(HISTORY_KEY);
    setHistory([]);
  };

  const hasResults =
    suggestions.products.length > 0 ||
    suggestions.categories.length > 0 ||
    suggestions.brands.length > 0;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          executeSearch(query);
        }}
        className="relative flex overflow-hidden rounded-md bg-white shadow-sm ring-1 ring-transparent focus-within:ring-2 focus-within:ring-brand-500"
      >
        <input
          type="search"
          autoFocus={autoFocus}
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder="Search products, brands and deals..."
          className="w-full min-w-0 bg-white py-2 pl-3.5 pr-8 text-sm text-navy-900 placeholder-slate-500 focus:outline-none"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery('')}
            aria-label="Clear search"
            className="absolute right-12 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-700"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
        <button
          type="submit"
          aria-label="Search"
          className="flex shrink-0 items-center justify-center bg-brand-500 px-3.5 text-navy-900 transition hover:bg-brand-600 hover:text-white"
        >
          <Search className="h-4 w-4" />
        </button>
      </form>

      {open && (query.trim().length >= 2 || history.length > 0) && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl sm:left-auto sm:min-w-[320px]">
          {query.trim().length >= 2 ? (
            <div className="max-h-96 overflow-y-auto p-2">
              {loading ? (
                <p className="px-3 py-4 text-center text-xs text-slate-500">Searching...</p>
              ) : !hasResults ? (
                <p className="px-3 py-4 text-center text-xs text-slate-500">
                  No quick matches for &ldquo;{query.trim()}&rdquo;
                </p>
              ) : (
                <div className="space-y-2">
                  {suggestions.products.length > 0 && (
                    <div>
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Products
                      </p>
                      {suggestions.products.map((p) => {
                        const img = p.images?.find((i) => i.isPrimary)?.url || p.images?.[0]?.url;
                        return (
                          <Link
                            key={p._id}
                            to={`/product/${p.slug}`}
                            onClick={() => {
                              setOpen(false);
                              if (onNavigate) onNavigate();
                            }}
                            className="flex items-center gap-3 rounded-lg px-2 py-2 hover:bg-slate-50"
                          >
                            {img && (
                              <img
                                src={img}
                                alt={p.title}
                                className="h-9 w-9 shrink-0 rounded border border-slate-200 object-cover"
                              />
                            )}
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-xs font-semibold text-navy-900">{p.title}</p>
                              {typeof p.currentPrice === 'number' && (
                                <p className="text-[11px] font-medium text-brand-700">
                                  {formatCurrency(p.currentPrice, p.currency)}
                                </p>
                              )}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  )}

                  {suggestions.categories.length > 0 && (
                    <div className="border-t border-slate-100 pt-2">
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Categories
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {suggestions.categories.map((c) => (
                          <Link
                            key={c._id}
                            to={`/category/${c.slug}`}
                            onClick={() => {
                              setOpen(false);
                              if (onNavigate) onNavigate();
                            }}
                            className="rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-700"
                          >
                            {c.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  {suggestions.brands.length > 0 && (
                    <div className="border-t border-slate-100 pt-2">
                      <p className="px-2 pb-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Brands
                      </p>
                      <div className="flex flex-wrap gap-1.5 px-2">
                        {suggestions.brands.map((b) => (
                          <Link
                            key={b._id}
                            to={`/brand/${b.slug}`}
                            onClick={() => {
                              setOpen(false);
                              if (onNavigate) onNavigate();
                            }}
                            className="rounded-full bg-brand-50 px-2.5 py-1 text-[11px] font-medium text-brand-700 hover:bg-brand-100"
                          >
                            {b.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={() => executeSearch(query)}
                    className="mt-1 w-full rounded-lg bg-slate-50 py-2 text-center text-xs font-semibold text-brand-600 hover:bg-brand-50"
                  >
                    See all results for &ldquo;{query.trim()}&rdquo; →
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="p-2">
              <div className="flex items-center justify-between px-2 pb-1">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                  Recent Searches
                </p>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="inline-flex items-center gap-1 text-[10px] font-medium text-slate-500 hover:text-red-600"
                >
                  <Trash2 className="h-3 w-3" /> Clear
                </button>
              </div>
              {history.map((term) => (
                <button
                  key={term}
                  type="button"
                  onClick={() => {
                    setQuery(term);
                    executeSearch(term);
                  }}
                  className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-xs text-slate-700 hover:bg-slate-50"
                >
                  <Clock className="h-3.5 w-3.5 text-slate-400" />
                  <span className="truncate">{term}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
