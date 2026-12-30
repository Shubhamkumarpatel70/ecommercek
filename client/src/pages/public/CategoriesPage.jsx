import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, FolderTree } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Spinner } from '../../components/common/Spinner';
import { EmptyState } from '../../components/common/EmptyState';
import { categoryService } from '../../services/categoryService';

export const CategoriesPage = () => {
  const { data, isLoading } = useQuery({
    queryKey: ['categories-public', 'tree'],
    queryFn: () => categoryService.list({ tree: true }),
  });

  const categories = data?.data?.categories || [];

  return (
    <PublicLayout>
      <div className="bg-slate-50 py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <nav className="mb-3 text-xs text-slate-500">
            <Link to="/" className="hover:text-brand-600">Home</Link> /{' '}
            <span className="font-medium text-navy-900">Categories</span>
          </nav>
          <h1 className="text-3xl font-bold tracking-tight text-navy-900">All Categories</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse curated product collections across trusted online marketplaces.
          </p>
        </div>
      </div>

      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="lg" label="Loading categories..." />
          </div>
        ) : categories.length === 0 ? (
          <EmptyState
            icon={FolderTree}
            title="No categories available"
            description="Check back soon as we add more categories."
          />
        ) : (
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <div key={cat._id} className="card overflow-hidden transition hover:shadow-card-hover">
                <Link to={`/category/${cat.slug}`} className="block aspect-[16/9] bg-slate-100">
                  {cat.image?.url ? (
                    <img
                      src={cat.image.url}
                      alt={cat.name}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full items-center justify-center text-slate-300">
                      <FolderTree className="h-10 w-10" />
                    </div>
                  )}
                </Link>
                <div className="p-5">
                  <Link
                    to={`/category/${cat.slug}`}
                    className="flex items-center justify-between text-lg font-bold text-navy-900 hover:text-brand-600"
                  >
                    <span>{cat.name}</span>
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                  {cat.description && (
                    <p className="mt-1 text-xs text-slate-600">{cat.description}</p>
                  )}
                  {(cat.children || []).length > 0 && (
                    <div className="mt-4 flex flex-wrap gap-2">
                      {cat.children.map((child) => (
                        <Link
                          key={child._id}
                          to={`/category/${child.slug}`}
                          className="rounded-full border border-slate-200 bg-slate-50 px-3 py-1 text-xs font-medium text-slate-700 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                        >
                          {child.name}
                        </Link>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
