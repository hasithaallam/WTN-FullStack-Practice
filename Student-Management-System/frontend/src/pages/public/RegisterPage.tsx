import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, UserPlus, ArrowLeft } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { getErrorMessage } from '../../api/client';

export const RegisterPage: React.FC = () => {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (password.length < 6) return setError('Password must be at least 6 characters.');
    if (password !== confirm) return setError('Passwords do not match.');
    setLoading(true);
    try {
      await register(fullName.trim(), email.trim(), password);
      showToast('Student account created successfully!', 'success');
      navigate('/student/dashboard');
    } catch (err) {
      setError(getErrorMessage(err, 'Registration failed'));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-brand-50/40 to-sky-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md">
        <Link to="/" className="inline-flex items-center gap-1.5 text-sm font-semibold text-slate-600 hover:text-slate-900 mb-4">
          <ArrowLeft className="w-4 h-4" /> Back to Home
        </Link>
        <div className="card p-8 shadow-lg">
          <h1 className="text-xl font-extrabold text-slate-900">Student Registration</h1>
          <p className="text-xs text-slate-500 mt-1 mb-6">Create your EduPulse student portal account</p>

          {error && <div className="mb-4 rounded-xl bg-rose-50 border border-rose-200 px-3.5 py-2.5 text-sm text-rose-800">{error}</div>}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label" htmlFor="reg-name">Full Name</label>
              <input id="reg-name" required minLength={2} className="input-field" placeholder="Full Name"
                value={fullName} onChange={(e) => setFullName(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="reg-email">Email Address</label>
              <input id="reg-email" type="email" required className="input-field" placeholder="student@edupulse.edu"
                value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div>
              <label className="label" htmlFor="reg-pw">Password</label>
              <div className="relative">
                <input id="reg-pw" type={showPw ? 'text' : 'password'} required minLength={6} className="input-field pr-10"
                  placeholder="Min. 6 characters" value={password} onChange={(e) => setPassword(e.target.value)} />
                <button type="button" onClick={() => setShowPw(!showPw)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div>
              <label className="label" htmlFor="reg-confirm">Confirm Password</label>
              <input
                id="reg-confirm"
                type={showPw ? 'text' : 'password'}
                required
                className={`input-field ${confirm.length > 0 && password !== confirm ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-500/20' : ''}`}
                placeholder="Re-enter password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
              />
              {confirm.length > 0 && password !== confirm && (
                <p className="text-xs text-rose-600 mt-1">Passwords do not match.</p>
              )}
            </div>
            <button type="submit" disabled={loading || (confirm.length > 0 && password !== confirm)} className="btn-primary w-full py-3">
              <UserPlus className="w-4 h-4" /> {loading ? 'Creating account...' : 'Create Student Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-sm text-slate-600">
            Already registered? <Link to="/login" className="font-semibold text-brand-600 hover:underline">Sign In</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
