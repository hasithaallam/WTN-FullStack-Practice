import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, KeyRound } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { useToast } from '../../context/ToastContext';

export const ForgotPasswordPage: React.FC = () => {
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [resetToken, setResetToken] = useState('');
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(''); setLoading(true);
    try {
      const { data } = await api.post('/api/auth/forgot-password', { email: email.trim() });
      setMsg(data.message);
      if (data.resetToken) setResetToken(data.resetToken);
      showToast('Reset token requested', 'info');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/login" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Sign In
        </Link>
        <div className="card p-8 shadow-lg">
          <KeyRound className="w-8 h-8 text-brand-600 mb-3" />
          <h1 className="text-xl font-extrabold text-slate-900">Forgot Password</h1>
          <p className="text-xs text-slate-500 mt-1 mb-6">Generate a secure 30-minute reset token for your account.</p>
          {error && <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-800">{error}</div>}
          {msg && (
            <div className="mb-4 rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-3 text-sm text-emerald-900 space-y-2">
              <p>{msg}</p>
              {resetToken && (
                <div>
                  <p className="text-xs font-semibold uppercase text-emerald-700">Local Dev Reset Token:</p>
                  <code className="block mt-1 p-2 rounded bg-white border text-xs break-all select-all">{resetToken}</code>
                  <Link to={`/reset-password?token=${resetToken}`} className="inline-block mt-2 text-xs font-bold text-brand-700 hover:underline">
                    Proceed to Reset Password →
                  </Link>
                </div>
              )}
            </div>
          )}
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Account Email</label>
              <input type="email" required className="input-field" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <button type="submit" disabled={loading} className="btn-primary w-full">
              {loading ? 'Generating...' : 'Generate Reset Token'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

export const ResetPasswordPage: React.FC = () => {
  const { showToast } = useToast();
  const params = new URLSearchParams(window.location.search);
  const [token, setToken] = useState(params.get('token') || '');
  const [newPassword, setNewPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [done, setDone] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const mismatch = confirm.length > 0 && newPassword !== confirm;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (newPassword.length < 6) return setError('Password must be at least 6 characters.');
    if (newPassword !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await api.post('/api/auth/reset-password', { token: token.trim(), newPassword });
      setDone(true);
      showToast('Password reset successfully!', 'success');
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md card p-8 shadow-lg">
        <h1 className="text-xl font-extrabold text-slate-900">Reset Password</h1>
        <p className="text-xs text-slate-500 mt-1 mb-6">Enter your reset token and choose a new password.</p>
        {error && <div role="alert" className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3 py-2 text-sm text-rose-800">{error}</div>}
        {done ? (
          <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-900">
            Password updated! <Link to="/login" className="font-bold text-brand-700 hover:underline">Sign in now →</Link>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Reset Token</label>
              <input required className="input-field" value={token} onChange={(e) => setToken(e.target.value)} />
            </div>
            <div>
              <label className="label">New Password</label>
              <input type="password" required minLength={6} className="input-field" placeholder="Min. 6 characters" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} />
            </div>
            <div>
              <label className="label">Confirm New Password</label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="Re-enter new password"
                className={`input-field ${mismatch ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              {mismatch && <p className="text-xs text-rose-600 mt-1">Passwords do not match.</p>}
            </div>
            <button type="submit" disabled={loading || mismatch} className="btn-primary w-full">
              {loading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
};
