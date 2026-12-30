import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ChevronDown, HelpCircle } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { Spinner } from '../../components/common/Spinner';
import { publicService } from '../../services/publicService';

const DEFAULT_FAQS = [
  {
    question: 'Do I purchase products directly on this website?',
    answer:
      'No. We are a curated affiliate product discovery platform. Clicking a deal button redirects you securely to trusted external marketplaces such as Amazon or Flipkart, where you complete your purchase.',
  },
  {
    question: 'Do affiliate links cost me extra?',
    answer:
      'Never. You pay the exact same price on the destination marketplace. We may earn a small referral commission from qualifying purchases at no additional cost to you.',
  },
  {
    question: 'How often are prices and availability updated?',
    answer:
      'Prices shown here are reference snapshots at the time of publishing. Final pricing, offers, and stock availability are always determined on the destination store.',
  },
];

export const FaqPage = () => {
  const [openIdx, setOpenIdx] = useState(0);

  const { data, isLoading } = useQuery({
    queryKey: ['public-settings'],
    queryFn: publicService.getPublicSettings,
    staleTime: 5 * 60 * 1000,
  });

  const configured = (data?.data?.settings?.faqItems || [])
    .filter((f) => f.isActive !== false && f.question && f.answer)
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0));

  const faqs = configured.length > 0 ? configured : DEFAULT_FAQS;

  return (
    <PublicLayout>
      <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="text-center">
          <span className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
            <HelpCircle className="h-6 w-6" />
          </span>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
            Frequently Asked Questions
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Answers to common questions about how our affiliate product discovery platform works.
          </p>
        </div>

        {isLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Spinner size="md" label="Loading FAQs..." />
          </div>
        ) : (
          <div className="mt-10 space-y-3">
            {faqs.map((item, idx) => {
              const isOpen = openIdx === idx;
              return (
                <div key={`${item.question}-${idx}`} className="card overflow-hidden">
                  <button
                    type="button"
                    onClick={() => setOpenIdx(isOpen ? -1 : idx)}
                    className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left"
                  >
                    <span className="text-sm font-semibold text-navy-900">{item.question}</span>
                    <ChevronDown
                      className={`h-4 w-4 shrink-0 text-slate-400 transition ${
                        isOpen ? 'rotate-180 text-brand-600' : ''
                      }`}
                    />
                  </button>
                  {isOpen && (
                    <div className="border-t border-slate-100 bg-slate-50/50 px-5 py-4 text-sm leading-relaxed text-slate-600 whitespace-pre-wrap">
                      {item.answer}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        <div className="mt-10 rounded-xl border border-slate-200 bg-slate-50 p-6 text-center">
          <p className="text-sm font-medium text-navy-900">Still have questions?</p>
          <p className="mt-1 text-xs text-slate-600">
            Reach out to our team and we will be happy to assist.
          </p>
          <Link to="/contact" className="btn-primary mt-4 py-2 text-xs">
            Contact Us
          </Link>
        </div>
      </div>
    </PublicLayout>
  );
};
