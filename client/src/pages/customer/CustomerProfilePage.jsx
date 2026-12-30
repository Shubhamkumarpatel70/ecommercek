import { useRef, useState } from 'react';
import { Camera, User as UserIcon } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Spinner } from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { mediaService } from '../../services/mediaService';
import { getErrorMessage } from '../../services/api';
import { CUSTOMER_NAV_ITEMS } from './navItems';

export const CustomerProfilePage = () => {
  const { user, setUser } = useAuth();
  const fileRef = useRef(null);
  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [saving, setSaving] = useState(false);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);

  const handleAvatarChange = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    try {
      const res = await mediaService.uploadAvatar(file);
      setUser(res.data.user);
      toast.success('Profile picture updated');
    } catch (err) {
      toast.error(getErrorMessage(err, 'Could not upload profile picture'));
    } finally {
      setUploadingAvatar(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await authService.updateProfile(form);
      setUser(res.data.user);
      toast.success('Profile updated successfully');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Update your personal information and profile picture"
      badgeLabel="Customer Account"
      navItems={CUSTOMER_NAV_ITEMS}
      theme="customer"
    >
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="card flex flex-col items-center p-6 text-center">
          <div className="relative h-24 w-24 overflow-hidden rounded-full border-2 border-slate-200 bg-brand-50">
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt={user.name} className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-brand-600">
                <UserIcon className="h-10 w-10" />
              </div>
            )}
          </div>
          <h2 className="mt-4 text-base font-bold text-navy-900">{user?.name}</h2>
          <p className="text-xs text-slate-500">{user?.email}</p>

          <input
            ref={fileRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            className="hidden"
            onChange={handleAvatarChange}
          />
          <button
            type="button"
            disabled={uploadingAvatar}
            onClick={() => fileRef.current?.click()}
            className="btn-secondary mt-4 py-2 text-xs"
          >
            {uploadingAvatar ? (
              <Spinner size="sm" />
            ) : (
              <>
                <Camera className="h-3.5 w-3.5" />
                Upload Photo
              </>
            )}
          </button>
          <p className="mt-2 text-[11px] text-slate-400">JPEG, PNG, WebP or GIF · max 5 MB</p>
        </div>

        <form onSubmit={handleSubmit} className="card space-y-4 p-6 lg:col-span-2">
          <h2 className="text-sm font-semibold text-navy-900">Account Information</h2>
          <div>
            <label className="label-text">Email address (read-only)</label>
            <input disabled className="input-field" value={user?.email || ''} />
          </div>
          <div>
            <label className="label-text">Full Name</label>
            <input
              required
              className="input-field"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Phone Number</label>
            <input
              className="input-field"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="Optional"
            />
          </div>
          <div>
            <label className="label-text">Bio</label>
            <textarea
              rows={3}
              className="input-field"
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              placeholder="Tell us what kinds of deals you like..."
            />
          </div>
          <button type="submit" disabled={saving} className="btn-primary py-2">
            {saving ? <Spinner size="sm" /> : 'Save Changes'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
