import { useQuery } from '@tanstack/react-query';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Spinner } from '../../components/common/Spinner';
import { publicService } from '../../services/publicService';

const PAGE_CONFIG = {
  about: {
    title: 'About Us',
    field: 'about',
    fallback:
      'We are a multi-category affiliate product discovery platform helping shoppers discover curated products and compare offers across trusted online marketplaces.',
  },
  privacy: {
    title: 'Privacy Policy',
    field: 'privacyPolicy',
    fallback:
      'We respect your privacy. We collect only the information necessary to operate your account, wishlist, newsletter subscription, and privacy-conscious anonymous analytics.',
  },
  terms: {
    title: 'Terms & Conditions',
    field: 'termsAndConditions',
    fallback:
      'Product details, prices, and availability are subject to change on external marketplaces. Purchases are governed by the terms and return policies of the destination store.',
  },
  disclosure: {
    title: 'Affiliate Disclosure',
    isDisclosure: true,
    fallback:
      'Disclosure: As an affiliate platform, we may earn a small commission when you purchase through links on our site at no extra cost to you.',
  },
};

export const PolicyPage = ({ type = 'about' }) => {
  const cfg = PAGE_CONFIG[type] || PAGE_CONFIG.about;

  const { data, isLoading } = useQuery({
    queryKey: ['public-settings'],
    queryFn: publicService.getPublicSettings,
    staleTime: 5 * 60 * 1000,
  });

  const settings = data?.data?.settings;
  const content = cfg.isDisclosure
    ? settings?.affiliateDisclosure || cfg.fallback
    : settings?.policyPages?.[cfg.field] || cfg.fallback;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">{cfg.title}</h1>
        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="md" label="Loading..." />
          </div>
        ) : (
          <div className="card mt-6 p-6 sm:p-8">
            <div className="space-y-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {content}
            </div>
          </div>
        )}
      </div>
    </PublicLayout>
  );
};
