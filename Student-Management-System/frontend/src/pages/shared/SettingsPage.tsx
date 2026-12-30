import React, { useState } from 'react';
import { Lock, ShieldCheck, Eye, EyeOff, AlertCircle, CheckCircle2 } from 'lucide-react';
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
  const [showPw, setShowPw] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const mismatch = confirm.length > 0 && newPassword !== confirm;

  const handleChangePw = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (newPassword.length < 6) {
      return setError('New password must be at least 6 characters long.');
    }
    if (newPassword === currentPassword) {
      return setError('New password must be different from your current password.');
    }
    if (newPassword !== confirm) {
      return setError('New password and confirmation do not match.');
    }
    setLoading(true);
    try {
      await api.post('/api/auth/change-password', { currentPassword, newPassword });
      setCurrentPassword(''); setNewPassword(''); setConfirm('');
      setSuccess('Password updated successfully.');
      showToast('Password updated successfully!', 'success');
    } catch (err) {
      setError(getErrorMessage(err, 'Failed to update password.'));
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
            {user?.role === 'STUDENT' && (
              <div className="flex justify-between border-b pb-2">
                <span className="text-slate-500">Student Profile</span>
                <span className={`font-semibold ${user.profileId ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {user.profileId ? `Linked (#${user.profileId})` : 'Link Pending'}
                </span>
              </div>
            )}
            <div className="flex justify-between"><span className="text-slate-500">Account Status</span><span className="font-semibold text-emerald-600">ACTIVE</span></div>
          </div>
        </div>

        <form onSubmit={handleChangePw} className="card p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <Lock className="w-5 h-5 text-brand-600" /> Change Password
            </div>
            <button type="button" onClick={() => setShowPw(!showPw)} className="text-xs font-medium text-slate-500 hover:text-slate-800 inline-flex items-center gap-1">
              {showPw ? <><EyeOff className="w-3.5 h-3.5" /> Hide</> : <><Eye className="w-3.5 h-3.5" /> Show</>}
            </button>
          </div>
          {error && (
            <div role="alert" className="rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <span>{error}</span>
            </div>
          )}
          {success && (
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-sm text-emerald-800 flex items-start gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
              <span>{success}</span>
            </div>
          )}
          <div>
            <label className="label" htmlFor="cur-pw">Current Password</label>
            <input id="cur-pw" type={showPw ? 'text' : 'password'} required className="input-field" value={currentPassword} onChange={(e) => { setCurrentPassword(e.target.value); setError(''); }} />
          </div>
          <div>
            <label className="label" htmlFor="new-pw">New Password</label>
            <input id="new-pw" type={showPw ? 'text' : 'password'} required minLength={6} placeholder="Min. 6 characters" className="input-field" value={newPassword} onChange={(e) => { setNewPassword(e.target.value); setError(''); }} />
          </div>
          <div>
            <label className="label" htmlFor="confirm-pw">Confirm New Password</label>
            <input
              id="confirm-pw"
              type={showPw ? 'text' : 'password'}
              required
              minLength={6}
              placeholder="Re-enter new password"
              className={`input-field ${mismatch ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
              value={confirm}
              onChange={(e) => { setConfirm(e.target.value); setError(''); }}
            />
            {mismatch && <p className="text-xs text-rose-600 mt-1">Passwords do not match.</p>}
          </div>
          <button type="submit" disabled={loading || mismatch} className="btn-primary w-full">
            {loading ? 'Updating...' : 'Update Password'}
          </button>
        </form>
      </div>
    </DashboardLayout>
  );
};
