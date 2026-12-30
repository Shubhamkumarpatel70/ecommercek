import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { toast } from 'sonner';
import { Eye, Mail, MessageSquare, Search, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Modal } from '../../components/common/Modal';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { EmptyState } from '../../components/common/EmptyState';
import { Pagination } from '../../components/common/Pagination';
import { Spinner } from '../../components/common/Spinner';
import { StatusBadge } from '../../components/common/StatusBadge';
import { contactService } from '../../services/contactService';
import { getErrorMessage } from '../../services/api';
import { formatDateTime } from '../../utils/format';
import { SUPER_ADMIN_NAV_ITEMS } from './navItems';

const STATUS_TABS = ['ALL', 'NEW', 'READ', 'REPLIED', 'ARCHIVED'];

export const ManageMessagesPage = () => {
  const queryClient = useQueryClient();
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('ALL');
  const [search, setSearch] = useState('');
  const [selected, setSelected] = useState(null);
  const [editStatus, setEditStatus] = useState('READ');
  const [editNotes, setEditNotes] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);

  const { data, isLoading } = useQuery({
    queryKey: ['contact-messages', { page, status, search }],
    queryFn: () =>
      contactService.list({
        page,
        limit: 15,
        status,
        search: search.trim() || undefined,
      }),
  });

  const messages = data?.data?.messages || [];
  const counts = data?.data?.counts || {};
  const meta = data?.meta;

  const updateMutation = useMutation({
    mutationFn: ({ id, payload }) => contactService.update(id, payload),
    onSuccess: () => {
      toast.success('Message updated');
      queryClient.invalidateQueries({ queryKey: ['contact-messages'] });
      setSelected(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to update message')),
  });

  const deleteMutation = useMutation({
    mutationFn: (id) => contactService.remove(id),
    onSuccess: () => {
      toast.success('Message deleted');
      queryClient.invalidateQueries({ queryKey: ['contact-messages'] });
      setDeleteTarget(null);
      if (selected?._id === deleteTarget?._id) setSelected(null);
    },
    onError: (err) => toast.error(getErrorMessage(err, 'Failed to delete message')),
  });

  const openMessage = (msg) => {
    setSelected(msg);
    setEditStatus(msg.status === 'NEW' ? 'READ' : msg.status);
    setEditNotes(msg.adminNotes || '');
    if (msg.status === 'NEW') {
      contactService
        .update(msg._id, { status: 'READ' })
        .then(() => queryClient.invalidateQueries({ queryKey: ['contact-messages'] }))
        .catch(() => {});
    }
  };

  return (
    <DashboardLayout
      title="Contact Messages"
      subtitle="Review, track, and annotate inquiries submitted from the public contact form"
      badgeLabel="Super Admin"
      navItems={SUPER_ADMIN_NAV_ITEMS}
      theme="super-admin"
    >
      <div className="space-y-4">
        <div className="card flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => {
                  setStatus(tab);
                  setPage(1);
                }}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  status === tab
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {tab} ({counts[tab] ?? 0})
              </button>
            ))}
          </div>

          <div className="relative w-full lg:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, email, or subject..."
              className="input-field py-2 pl-9 text-xs"
            />
          </div>
        </div>

        <div className="card overflow-hidden">
          {isLoading ? (
            <div className="flex h-48 items-center justify-center">
              <Spinner size="md" label="Loading messages..." />
            </div>
          ) : messages.length === 0 ? (
            <div className="p-6">
              <EmptyState
                icon={MessageSquare}
                title="No messages found"
                description="Submissions from the Contact Us page will appear in this inbox."
              />
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                    <tr>
                      <th className="px-5 py-3">Sender</th>
                      <th className="px-5 py-3">Subject</th>
                      <th className="px-5 py-3">Status</th>
                      <th className="px-5 py-3">Received</th>
                      <th className="px-5 py-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {messages.map((msg) => (
                      <tr
                        key={msg._id}
                        className={`hover:bg-slate-50/70 ${msg.status === 'NEW' ? 'bg-blue-50/30' : ''}`}
                      >
                        <td className="px-5 py-3">
                          <p className="font-medium text-navy-900">{msg.name}</p>
                          <p className="text-xs text-slate-500">{msg.email}</p>
                        </td>
                        <td className="max-w-[300px] truncate px-5 py-3 text-slate-700">
                          {msg.subject}
                        </td>
                        <td className="px-5 py-3">
                          <StatusBadge status={msg.status} />
                        </td>
                        <td className="whitespace-nowrap px-5 py-3 text-xs text-slate-500">
                          {formatDateTime(msg.createdAt)}
                        </td>
                        <td className="px-5 py-3 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openMessage(msg)}
                              className="rounded-lg border border-slate-200 p-1.5 text-slate-600 hover:bg-slate-50 hover:text-brand-600"
                              title="View message"
                            >
                              <Eye className="h-3.5 w-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(msg)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-600 hover:bg-red-50"
                              title="Delete message"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              <Pagination meta={meta} onPageChange={setPage} />
            </>
          )}
        </div>
      </div>

      <Modal
        isOpen={Boolean(selected)}
        onClose={() => setSelected(null)}
        title={selected?.subject || 'Message Details'}
        subtitle={selected ? `From ${selected.name} (${selected.email})` : ''}
        maxWidth="max-w-xl"
      >
        {selected && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
              <span>Received {formatDateTime(selected.createdAt)}</span>
              <a
                href={`mailto:${selected.email}?subject=${encodeURIComponent(`Re: ${selected.subject}`)}`}
                className="inline-flex items-center gap-1.5 font-semibold text-brand-600 hover:underline"
              >
                <Mail className="h-3.5 w-3.5" />
                Reply via Email
              </a>
            </div>

            <div className="rounded-lg border border-slate-200 bg-slate-50 p-4 text-sm leading-relaxed text-slate-700 whitespace-pre-wrap">
              {selected.message}
            </div>

            <div>
              <label className="label-text">Status</label>
              <select
                value={editStatus}
                onChange={(e) => setEditStatus(e.target.value)}
                className="input-field"
              >
                <option value="NEW">NEW</option>
                <option value="READ">READ</option>
                <option value="REPLIED">REPLIED</option>
                <option value="ARCHIVED">ARCHIVED</option>
              </select>
            </div>

            <div>
              <label className="label-text">Internal Admin Notes</label>
              <textarea
                value={editNotes}
                onChange={(e) => setEditNotes(e.target.value)}
                className="input-field min-h-[80px]"
                placeholder="Add notes about follow-up or resolution..."
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button type="button" onClick={() => setSelected(null)} className="btn-secondary py-2">
                Close
              </button>
              <button
                type="button"
                disabled={updateMutation.isPending}
                onClick={() =>
                  updateMutation.mutate({
                    id: selected._id,
                    payload: { status: editStatus, adminNotes: editNotes },
                  })
                }
                className="btn-primary py-2"
              >
                {updateMutation.isPending ? 'Saving...' : 'Update Message'}
              </button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => deleteMutation.mutate(deleteTarget._id)}
        title="Delete Message"
        message={`Delete the inquiry "${deleteTarget?.subject}" from ${deleteTarget?.email}?`}
        confirmLabel="Delete"
        isLoading={deleteMutation.isPending}
      />
    </DashboardLayout>
  );
};
