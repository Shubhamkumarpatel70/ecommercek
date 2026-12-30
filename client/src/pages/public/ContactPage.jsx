import { useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import { toast } from 'sonner';
import { CheckCircle2, Mail, MapPin, Phone, Send } from 'lucide-react';
import { PublicLayout } from '../../layouts/PublicLayout';
import { contactService } from '../../services/contactService';
import { publicService } from '../../services/publicService';
import { getErrorMessage } from '../../services/api';

const EMPTY_FORM = { name: '', email: '', subject: '', message: '' };

export const ContactPage = () => {
  const [form, setForm] = useState(EMPTY_FORM);
  const [submitted, setSubmitted] = useState(false);

  const { data: settingsData } = useQuery({
    queryKey: ['public-settings'],
    queryFn: publicService.getPublicSettings,
    staleTime: 5 * 60 * 1000,
  });

  const settings = settingsData?.data?.settings;

  const submitMutation = useMutation({
    mutationFn: (payload) => contactService.submit(payload),
    onSuccess: (res) => {
      toast.success(res?.message || 'Message sent successfully');
      setSubmitted(true);
      setForm(EMPTY_FORM);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Unable to send message right now.')),
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    submitMutation.mutate({
      name: form.name.trim(),
      email: form.email.trim(),
      subject: form.subject.trim(),
      message: form.message.trim(),
    });
  };

  return (
    <PublicLayout>
      <div className="mx-auto max-w-6xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">Contact Us</h1>
          <p className="mt-2 text-sm text-slate-600">
            Have a question about a product listing, partnership, or feedback? Send us a message and
            our team will get back to you.
          </p>
        </div>

        <div className="mt-10 grid gap-8 lg:grid-cols-3">
          {/* Contact Details */}
          <div className="card space-y-5 p-6">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-slate-500">
              Reach Us Directly
            </h2>
            <div className="space-y-4 text-sm text-slate-700">
              {settings?.contactEmail && (
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Mail className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Email</p>
                    <a
                      href={`mailto:${settings.contactEmail}`}
                      className="font-medium text-navy-900 hover:text-brand-600"
                    >
                      {settings.contactEmail}
                    </a>
                  </div>
                </div>
              )}
              {settings?.contactPhone && (
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <Phone className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Phone</p>
                    <p className="font-medium text-navy-900">{settings.contactPhone}</p>
                  </div>
                </div>
              )}
              {settings?.contactAddress && (
                <div className="flex items-start gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                    <MapPin className="h-4 w-4" />
                  </span>
                  <div>
                    <p className="text-xs font-medium text-slate-500">Address</p>
                    <p className="font-medium text-navy-900">{settings.contactAddress}</p>
                  </div>
                </div>
              )}
            </div>
            <p className="rounded-lg bg-slate-50 p-3 text-xs text-slate-500">
              Note: For order fulfillment, shipping, or returns, please contact the marketplace store
              where you completed your purchase.
            </p>
          </div>

          {/* Contact Form */}
          <div className="card p-6 lg:col-span-2">
            {submitted ? (
              <div className="flex flex-col items-center justify-center py-12 text-center">
                <CheckCircle2 className="h-12 w-12 text-emerald-500" />
                <h2 className="mt-4 text-xl font-bold text-navy-900">Message Received!</h2>
                <p className="mt-2 max-w-md text-sm text-slate-600">
                  Thank you for contacting us. Our team has logged your inquiry and will review it
                  shortly.
                </p>
                <button
                  type="button"
                  onClick={() => setSubmitted(false)}
                  className="btn-secondary mt-6 py-2"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="label-text">Your Name *</label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="input-field"
                      placeholder="John Doe"
                      required
                      minLength={2}
                    />
                  </div>
                  <div>
                    <label className="label-text">Email Address *</label>
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="input-field"
                      placeholder="you@example.com"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="label-text">Subject *</label>
                  <input
                    type="text"
                    value={form.subject}
                    onChange={(e) => setForm({ ...form, subject: e.target.value })}
                    className="input-field"
                    placeholder="How can we help?"
                    required
                    minLength={3}
                  />
                </div>

                <div>
                  <label className="label-text">Message *</label>
                  <textarea
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="input-field min-h-[140px]"
                    placeholder="Share the details of your question or feedback..."
                    required
                    minLength={10}
                  />
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    disabled={submitMutation.isPending}
                    className="btn-primary py-2.5"
                  >
                    <Send className="h-4 w-4" />
                    {submitMutation.isPending ? 'Sending...' : 'Send Message'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      </div>
    </PublicLayout>
  );
};
