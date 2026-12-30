import React, { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { api, getErrorMessage } from '../../api/client';

export const SettingsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirm) return showToast('New passwords do not match', 'error');
    setLoading(true);
    try {
      await api.post('/api/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword(''); setNewPassword(''); setConfirm('');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <DashboardLayout title="Account Settings" subtitle="Manage your security credentials and session">
      <div className="grid md:grid-cols-2 gap-6 max-w-4xl">
        <div className="card p-6 space-y-3">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <ShieldCheck className="w-5 h-5 text-brand-600" /> Account Overview
          </div>
          <div className="text-sm space-y-2 pt-2">
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Full Name</span><span className="font-semibold">{user?.fullName}</span></div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Email</span><span className="font-semibold">{user?.email}</span></div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Role</span><span className="font-semibold text-brand-600">{user?.role}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Account Status</span><span className="font-semibold text-emerald-600">ACTIVE</span></div>
          </div>
        </div>

        <form onSubmit={handleChangePw} className="card p-6 space-y-4">
          <div className="flex items-center gap-2 font-bold text-slate-900">
            <Lock className="w-5 h-5 text-brand-600" /> Change Password
          </div>
          <div>
            <label className="label">Current Password</label>
            <input type="password" required className="input-field" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} />
          </div>
          <div>
            <label className="label">New Password</label>
            <input type="password" required minLength={6} className="input-field" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
          </div>
          <div>
            <label className="label">Confirm New Password</label>
            <input type="password" required minLength={6} className="input-field" value={confirm} onChange={(e) => setConfirm(e.target.value)} />
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
