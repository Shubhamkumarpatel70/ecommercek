import { useState } from 'react';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';
import { DashboardLayout } from '../../components/dashboard/DashboardLayout';
import { Spinner } from '../../components/common/Spinner';
import { useAuth } from '../../hooks/useAuth';
import { authService } from '../../services/authService';
import { getErrorMessage } from '../../services/api';
import { CUSTOMER_NAV_ITEMS } from './navItems';

export const CustomerSettingsPage = () => {
  const { logout } = useAuth();
  const [passwords, setPasswords] = useState({ currentPassword: '', newPassword: '' });
  const [saving, setSaving] = useState(false);

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      await authService.changePassword(passwords);
      toast.success('Password changed. Please sign in again.');
      await logout();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout
      title="Account Settings"
      subtitle="Manage your password and active session"
      badgeLabel="Customer Account"
      navItems={CUSTOMER_NAV_ITEMS}
      theme="customer"
    >
      <div className="grid gap-6 lg:grid-cols-2">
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
          <button type="submit" disabled={saving} className="btn-primary py-2">
            {saving ? <Spinner size="sm" /> : 'Update Password'}
          </button>
        </form>

        <div className="card flex flex-col justify-between p-6">
          <div>
            <h2 className="text-sm font-semibold text-navy-900">Session</h2>
            <p className="mt-1 text-xs text-slate-600">
              Sign out from this browser. Your wishlist remains safely stored in your account.
            </p>
          </div>
          <button type="button" onClick={logout} className="btn-secondary mt-6 w-fit py-2 text-red-600 hover:bg-red-50">
            <LogOut className="h-4 w-4" />
            Sign Out
          </button>
        </div>
      </div>
    </DashboardLayout>
  );
};
