import { useEffect, useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Plus, Save, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Spinner } from '../../components/common/Spinner';
import { settingsService } from '../../services/settingsService';
import { getErrorMessage } from '../../services/api';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

const TABS = [
  { id: 'general', label: 'General & Branding' },
  { id: 'contact', label: 'Contact & Social' },
  { id: 'homepage', label: 'Homepage Sections' },
  { id: 'policies', label: 'Disclosure & Policies' },
  { id: 'faq', label: 'FAQ Manager' },
  { id: 'seo', label: 'SEO & Workflow' },
];

const HOMEPAGE_TOGGLES = [
  { key: 'showHero', label: 'Hero Banner Section' },
  { key: 'showFeaturedCategories', label: 'Featured Categories Grid' },
  { key: 'showFeaturedProducts', label: 'Featured Products Row' },
  { key: 'showBestDeals', label: 'Best Deals Section' },
  { key: 'showPromoBanners', label: 'Mid-Page Promotional Banner' },
  { key: 'showTrendingProducts', label: 'Trending Products Row' },
  { key: 'showLatestProducts', label: 'Latest Additions Row' },
  { key: 'showNewsletter', label: 'Newsletter Signup Section' },
];

export const WebsiteSettingsPage = () => {
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState('general');
  const [form, setForm] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['website-settings-admin'],
    queryFn: settingsService.get,
  });

  useEffect(() => {
    const s = data?.data?.settings;
    if (s) {
      setForm({
        siteName: s.siteName || '',
        siteDescription: s.siteDescription || '',
        logoUrl: s.logo?.url || '',
        logoPublicId: s.logo?.publicId || '',
        faviconUrl: s.favicon?.url || '',
        faviconPublicId: s.favicon?.publicId || '',
        primaryColor: s.primaryColor || '#2563EB',
        secondaryColor: s.secondaryColor || '#0F172A',
        contactEmail: s.contactEmail || '',
        contactPhone: s.contactPhone || '',
        contactAddress: s.contactAddress || '',
        socialLinks: {
          facebook: s.socialLinks?.facebook || '',
          twitter: s.socialLinks?.twitter || '',
          instagram: s.socialLinks?.instagram || '',
          youtube: s.socialLinks?.youtube || '',
          linkedin: s.socialLinks?.linkedin || '',
        },
        footerContent: {
          aboutText: s.footerContent?.aboutText || '',
          copyrightText: s.footerContent?.copyrightText || '',
        },
        affiliateDisclosure: s.affiliateDisclosure || '',
        policyPages: {
          about: s.policyPages?.about || '',
          privacyPolicy: s.policyPages?.privacyPolicy || '',
          termsAndConditions: s.policyPages?.termsAndConditions || '',
        },
        faqItems: (s.faqItems || []).map((item, idx) => ({
          question: item.question || '',
          answer: item.answer || '',
          sortOrder: item.sortOrder ?? idx,
          isActive: item.isActive !== false,
        })),
        seoDefaults: {
          metaTitle: s.seoDefaults?.metaTitle || '',
          metaDescription: s.seoDefaults?.metaDescription || '',
          ogImage: s.seoDefaults?.ogImage || '',
          canonicalBaseUrl: s.seoDefaults?.canonicalBaseUrl || '',
        },
        homepageSections: {
          showHero: s.homepageSections?.showHero !== false,
          showFeaturedCategories: s.homepageSections?.showFeaturedCategories !== false,
          showFeaturedProducts: s.homepageSections?.showFeaturedProducts !== false,
          showTrendingProducts: s.homepageSections?.showTrendingProducts !== false,
          showLatestProducts: s.homepageSections?.showLatestProducts !== false,
          showBestDeals: s.homepageSections?.showBestDeals !== false,
          showPromoBanners: s.homepageSections?.showPromoBanners !== false,
          showNewsletter: s.homepageSections?.showNewsletter !== false,
        },
        requireAdminApproval: Boolean(s.requireAdminApproval),
      });
    }
  }, [data]);

  const saveMutation = useMutation({
    mutationFn: (payload) => settingsService.update(payload),
    onSuccess: () => {
      toast.success('Website settings saved');
      queryClient.invalidateQueries({ queryKey: ['website-settings-admin'] });
      queryClient.invalidateQueries({ queryKey: ['public-settings'] });
      queryClient.invalidateQueries({ queryKey: ['home-data'] });
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to save settings')),
  });

  const handleSave = (e) => {
    e.preventDefault();
    if (!form) return;
    saveMutation.mutate({
      siteName: form.siteName,
      siteDescription: form.siteDescription,
      logo: { url: form.logoUrl.trim(), publicId: form.logoPublicId || '' },
      favicon: { url: form.faviconUrl.trim(), publicId: form.faviconPublicId || '' },
      primaryColor: form.primaryColor,
      secondaryColor: form.secondaryColor,
      contactEmail: form.contactEmail,
      contactPhone: form.contactPhone,
      contactAddress: form.contactAddress,
      socialLinks: form.socialLinks,
      footerContent: form.footerContent,
      affiliateDisclosure: form.affiliateDisclosure,
      policyPages: form.policyPages,
      faqItems: form.faqItems.filter((f) => f.question.trim() && f.answer.trim()),
      seoDefaults: form.seoDefaults,
      homepageSections: form.homepageSections,
      requireAdminApproval: form.requireAdminApproval,
    });
  };

  const addFaq = () => {
    setForm((prev) => ({
      ...prev,
      faqItems: [
        ...prev.faqItems,
        { question: '', answer: '', sortOrder: prev.faqItems.length, isActive: true },
      ],
    }));
  };

  const updateFaq = (index, field, value) => {
    setForm((prev) => ({
      ...prev,
      faqItems: prev.faqItems.map((item, idx) =>
        idx === index ? { ...item, [field]: value } : item
      ),
    }));
  };

  const removeFaq = (index) => {
    setForm((prev) => ({
      ...prev,
      faqItems: prev.faqItems.filter((_, idx) => idx !== index),
    }));
  };

  return (
    <DashboardLayout
      title="Website Settings"
      subtitle="Configure branding, contact info, policies, FAQs, homepage sections, and SEO defaults"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      {isLoading || !form ? (
        <div className="flex h-64 items-center justify-center">
          <Spinner size="lg" label="Loading website settings..." />
        </div>
      ) : (
        <form onSubmit={handleSave} className="space-y-6">
          <div className="card overflow-hidden">
            <div className="flex flex-wrap gap-1 border-b border-slate-200 bg-slate-50/70 px-3 pt-2">
              {TABS.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`border-b-2 px-3.5 py-2.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? 'border-brand-600 text-brand-700'
                      : 'border-transparent text-slate-500 hover:text-navy-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <div className="p-6">
              {activeTab === 'general' && (
                <div className="max-w-2xl space-y-4">
                  <div>
                    <label className="label-text">Site Name</label>
                    <input
                      type="text"
                      value={form.siteName}
                      onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Site Description</label>
                    <textarea
                      value={form.siteDescription}
                      onChange={(e) => setForm({ ...form, siteDescription: e.target.value })}
                      className="input-field min-h-[80px]"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Logo URL (optional)</label>
                      <input
                        type="url"
                        value={form.logoUrl}
                        onChange={(e) => setForm({ ...form, logoUrl: e.target.value, logoPublicId: '' })}
                        className="input-field"
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <label className="label-text">Favicon URL (optional)</label>
                      <input
                        type="url"
                        value={form.faviconUrl}
                        onChange={(e) => setForm({ ...form, faviconUrl: e.target.value, faviconPublicId: '' })}
                        className="input-field"
                        placeholder="https://..."
                      />
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Primary Brand Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={form.primaryColor}
                          onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded border border-slate-300"
                        />
                        <input
                          type="text"
                          value={form.primaryColor}
                          onChange={(e) => setForm({ ...form, primaryColor: e.target.value })}
                          className="input-field font-mono text-xs"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="label-text">Secondary Color</label>
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={form.secondaryColor}
                          onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                          className="h-10 w-12 cursor-pointer rounded border border-slate-300"
                        />
                        <input
                          type="text"
                          value={form.secondaryColor}
                          onChange={(e) => setForm({ ...form, secondaryColor: e.target.value })}
                          className="input-field font-mono text-xs"
                        />
                      </div>
                    </div>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Footer About Text</label>
                      <textarea
                        value={form.footerContent.aboutText}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            footerContent: { ...form.footerContent, aboutText: e.target.value },
                          })
                        }
                        className="input-field min-h-[80px]"
                      />
                    </div>
                    <div>
                      <label className="label-text">Copyright Suffix</label>
                      <input
                        type="text"
                        value={form.footerContent.copyrightText}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            footerContent: { ...form.footerContent, copyrightText: e.target.value },
                          })
                        }
                        className="input-field"
                      />
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'contact' && (
                <div className="max-w-2xl space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Contact Email</label>
                      <input
                        type="email"
                        value={form.contactEmail}
                        onChange={(e) => setForm({ ...form, contactEmail: e.target.value })}
                        className="input-field"
                      />
                    </div>
                    <div>
                      <label className="label-text">Contact Phone</label>
                      <input
                        type="text"
                        value={form.contactPhone}
                        onChange={(e) => setForm({ ...form, contactPhone: e.target.value })}
                        className="input-field"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="label-text">Business Address</label>
                    <input
                      type="text"
                      value={form.contactAddress}
                      onChange={(e) => setForm({ ...form, contactAddress: e.target.value })}
                      className="input-field"
                    />
                  </div>
                  <div className="pt-2">
                    <h3 className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-500">
                      Social Media Links
                    </h3>
                    <div className="grid gap-3 sm:grid-cols-2">
                      {['facebook', 'twitter', 'instagram', 'youtube', 'linkedin'].map((network) => (
                        <div key={network}>
                          <label className="label-text capitalize">{network}</label>
                          <input
                            type="url"
                            value={form.socialLinks[network]}
                            onChange={(e) =>
                              setForm({
                                ...form,
                                socialLinks: { ...form.socialLinks, [network]: e.target.value },
                              })
                            }
                            className="input-field"
                            placeholder={`https://${network}.com/...`}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              )}

              {activeTab === 'homepage' && (
                <div className="max-w-xl space-y-3">
                  <p className="text-xs text-slate-500">
                    Toggle which sections are displayed on the public storefront homepage.
                  </p>
                  {HOMEPAGE_TOGGLES.map((item) => (
                    <label
                      key={item.key}
                      className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-4 py-3 hover:bg-slate-50"
                    >
                      <span className="text-sm font-medium text-navy-900">{item.label}</span>
                      <input
                        type="checkbox"
                        checked={form.homepageSections[item.key]}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            homepageSections: {
                              ...form.homepageSections,
                              [item.key]: e.target.checked,
                            },
                          })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                    </label>
                  ))}
                </div>
              )}

              {activeTab === 'policies' && (
                <div className="max-w-3xl space-y-5">
                  <div>
                    <label className="label-text">Affiliate Disclosure Statement</label>
                    <textarea
                      value={form.affiliateDisclosure}
                      onChange={(e) => setForm({ ...form, affiliateDisclosure: e.target.value })}
                      className="input-field min-h-[90px]"
                    />
                  </div>
                  <div>
                    <label className="label-text">About Us Page Content</label>
                    <textarea
                      value={form.policyPages.about}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          policyPages: { ...form.policyPages, about: e.target.value },
                        })
                      }
                      className="input-field min-h-[120px]"
                    />
                  </div>
                  <div>
                    <label className="label-text">Privacy Policy Content</label>
                    <textarea
                      value={form.policyPages.privacyPolicy}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          policyPages: { ...form.policyPages, privacyPolicy: e.target.value },
                        })
                      }
                      className="input-field min-h-[120px]"
                    />
                  </div>
                  <div>
                    <label className="label-text">Terms &amp; Conditions Content</label>
                    <textarea
                      value={form.policyPages.termsAndConditions}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          policyPages: { ...form.policyPages, termsAndConditions: e.target.value },
                        })
                      }
                      className="input-field min-h-[120px]"
                    />
                  </div>
                </div>
              )}

              {activeTab === 'faq' && (
                <div className="max-w-3xl space-y-4">
                  <div className="flex items-center justify-between">
                    <p className="text-xs text-slate-500">
                      Manage questions displayed on the public <code>/faq</code> page.
                    </p>
                    <button type="button" onClick={addFaq} className="btn-secondary py-1.5 text-xs">
                      <Plus className="h-3.5 w-3.5" />
                      Add FAQ
                    </button>
                  </div>
                  {form.faqItems.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500">
                      No FAQ items yet. Click &quot;Add FAQ&quot; to create one.
                    </p>
                  ) : (
                    form.faqItems.map((item, idx) => (
                      <div key={idx} className="space-y-3 rounded-lg border border-slate-200 p-4">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-slate-500">
                            FAQ #{idx + 1}
                          </span>
                          <div className="flex items-center gap-3">
                            <label className="flex items-center gap-1.5 text-xs text-slate-600">
                              <input
                                type="checkbox"
                                checked={item.isActive}
                                onChange={(e) => updateFaq(idx, 'isActive', e.target.checked)}
                                className="h-3.5 w-3.5 rounded border-slate-300 text-brand-600"
                              />
                              Visible
                            </label>
                            <button
                              type="button"
                              onClick={() => removeFaq(idx)}
                              className="text-red-500 hover:text-red-700"
                              title="Remove FAQ"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={item.question}
                          onChange={(e) => updateFaq(idx, 'question', e.target.value)}
                          placeholder="Question..."
                          className="input-field text-sm"
                        />
                        <textarea
                          value={item.answer}
                          onChange={(e) => updateFaq(idx, 'answer', e.target.value)}
                          placeholder="Answer..."
                          className="input-field min-h-[70px] text-sm"
                        />
                      </div>
                    ))
                  )}
                </div>
              )}

              {activeTab === 'seo' && (
                <div className="max-w-2xl space-y-4">
                  <div>
                    <label className="label-text">Default Meta Title</label>
                    <input
                      type="text"
                      value={form.seoDefaults.metaTitle}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          seoDefaults: { ...form.seoDefaults, metaTitle: e.target.value },
                        })
                      }
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">Default Meta Description</label>
                    <textarea
                      value={form.seoDefaults.metaDescription}
                      onChange={(e) =>
                        setForm({
                          ...form,
                          seoDefaults: { ...form.seoDefaults, metaDescription: e.target.value },
                        })
                      }
                      className="input-field min-h-[80px]"
                    />
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="label-text">Default OG Image URL</label>
                      <input
                        type="url"
                        value={form.seoDefaults.ogImage}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            seoDefaults: { ...form.seoDefaults, ogImage: e.target.value },
                          })
                        }
                        className="input-field"
                        placeholder="https://..."
                      />
                    </div>
                    <div>
                      <label className="label-text">Canonical Base URL</label>
                      <input
                        type="url"
                        value={form.seoDefaults.canonicalBaseUrl}
                        onChange={(e) =>
                          setForm({
                            ...form,
                            seoDefaults: { ...form.seoDefaults, canonicalBaseUrl: e.target.value },
                          })
                        }
                        className="input-field"
                        placeholder="https://yourdomain.com"
                      />
                    </div>
                  </div>
                  <div className="pt-3">
                    <label className="flex cursor-pointer items-center justify-between rounded-lg border border-slate-200 px-4 py-3">
                      <div>
                        <p className="text-sm font-semibold text-navy-900">
                          Require Super Admin Approval for Admin Products
                        </p>
                        <p className="text-xs text-slate-500">
                          When enabled, products submitted by Admins remain pending until approved.
                        </p>
                      </div>
                      <input
                        type="checkbox"
                        checked={form.requireAdminApproval}
                        onChange={(e) =>
                          setForm({ ...form, requireAdminApproval: e.target.checked })
                        }
                        className="h-4 w-4 rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                      />
                    </label>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end border-t border-slate-200 bg-slate-50 px-6 py-4">
              <button type="submit" disabled={saveMutation.isPending} className="btn-primary py-2.5">
                <Save className="h-4 w-4" />
                {saveMutation.isPending ? 'Saving...' : 'Save Settings'}
              </button>
            </div>
          </div>
        </form>
      )}
    </DashboardLayout>
  );
};
