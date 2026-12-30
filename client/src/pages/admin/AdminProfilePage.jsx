import { useState } from 'react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Spinner } from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { ADMIN_NAV_ITEMS } from './navItems';

export const AdminProfilePage = () => {
  const { user, setUser, logout } = useAuth();
  const [profile, setProfile] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    bio: user?.bio || '',
  });
  const [savingProfile, setSavingProfile] = useState(false);

  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [savingPassword, setSavingPassword] = useState(false);

  const handleProfileSave = async (e) => {
    e.preventDefault();
    setSavingProfile(true);
    try {
      const res = await authService.updateProfile(profile);
      setUser(res.data.user);
      toast.success('Profile updated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingProfile(false);
    }
  };

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSavingPassword(true);
    try {
      await authService.changePassword(passwords);
      toast.success('Password changed. Please sign in again.');
      await logout();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <DashboardLayout
      title="My Profile"
      subtitle="Update your administrator profile and password"
      badgeLabel="Administrator"
      navItems={ADMIN_NAV_ITEMS}
      theme="admin"
    >
      <div className="grid gap-6 lg:grid-cols-2">
        <form onSubmit={handleProfileSave} className="card space-y-4 p-6">
          <h2 className="text-sm font-semibold text-navy-900">Profile Details</h2>
          <div>
            <label className="label-text">Email (read-only)</label>
            <input disabled className="input-field" value={user?.email || ''} />
          </div>
          <div>
            <label className="label-text">Full Name</label>
            <input
              required
              className="input-field"
              value={profile.name}
              onChange={(e) => setProfile({ ...profile, name: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Phone</label>
            <input
              className="input-field"
              value={profile.phone}
              onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">Bio</label>
            <textarea
              rows={3}
              className="input-field"
              value={profile.bio}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
            />
          </div>
          <button type="submit" disabled={savingProfile} className="btn-primary py-2">
            {savingProfile ? <Spinner size="sm" /> : 'Save Profile'}
          </button>
        </form>

        <form onSubmit={handlePasswordChange} className="card space-y-4 p-6">
          <h2 className="text-sm font-semibold text-navy-900">Change Password</h2>
          <div>
            <label className="label-text">Current Password</label>
            <input
              required
              type="password"
              className="input-field"
              value={passwords.currentPassword}
              onChange={(e) => setPasswords({ ...passwords, currentPassword: e.target.value })}
            />
          </div>
          <div>
            <label className="label-text">New Password</label>
            <input
              required
              type="password"
              className="input-field"
              value={passwords.newPassword}
              onChange={(e) => setPasswords({ ...passwords, newPassword: e.target.value })}
              placeholder="Min 8 chars, upper, lower, number"
            />
          </div>
          <button type="submit" disabled={savingPassword} className="btn-navy py-2">
            {savingPassword ? <Spinner size="sm" /> : 'Update Password'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
