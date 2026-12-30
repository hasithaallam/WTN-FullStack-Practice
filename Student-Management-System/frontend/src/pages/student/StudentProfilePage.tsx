import React, { useEffect, useState } from 'react';
import { Save, RefreshCw } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Student } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentProfilePage: React.FC = () => {
  const { refreshUser } = useAuth();
  const { showToast } = useToast();
  const [student, setStudent] = useState<Student | null>(null);
  const [form, setForm] = useState({ phone: '', address: '', guardianName: '', guardianPhone: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [retrying, setRetrying] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const { data } = await api.get<Student>('/api/students/me');
      setStudent(data);
      setForm({
        phone: data.phone || '', address: data.address || '',
        guardianName: data.guardianName || '', guardianPhone: data.guardianPhone || '',
      });
    } catch (e) {
      setError(getErrorMessage(e, 'No linked student profile found yet.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const retryLink = async () => {
    setRetrying(true);
    try {
      await refreshUser();
      await load();
    } finally {
      setRetrying(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data } = await api.put<Student>('/api/students/me', form);
      setStudent(data);
      showToast('Profile updated successfully!', 'success');
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="My Profile" subtitle="View academic details and update permitted contact information">
      {loading ? <LoadingState /> : student ? (
        <div className="grid lg:grid-cols-2 gap-6 max-w-5xl">
          <div className="card p-6 space-y-3 text-sm">
            <div className="flex items-center justify-between border-b pb-3">
              <div>
                <h2 className="text-lg font-bold text-slate-900">{student.fullName}</h2>
                <p className="font-mono text-xs font-bold text-brand-700">{student.rollNumber}</p>
              </div>
              <Badge variant="green">{student.status}</Badge>
            </div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Email</span><span className="font-medium">{student.email}</span></div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Department</span><span className="font-medium">{student.departmentName}</span></div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Program</span><span className="font-medium">{student.program}</span></div>
            <div className="flex justify-between border-b pb-2"><span className="text-slate-500">Semester / Batch</span><span className="font-medium">Sem {student.currentSemester} · {student.batchYear}</span></div>
            <div className="flex justify-between"><span className="text-slate-500">Date of Birth</span><span className="font-medium">{student.dateOfBirth || '—'}</span></div>
          </div>

          <form onSubmit={save} className="card p-6 space-y-4">
            <h3 className="font-bold text-slate-900">Update Contact Information</h3>
            <div><label className="label">Phone</label><input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
            <div><label className="label">Address</label><textarea rows={2} className="input-field" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
            <div><label className="label">Guardian Name</label><input className="input-field" value={form.guardianName} onChange={(e) => setForm({ ...form, guardianName: e.target.value })} /></div>
            <div><label className="label">Guardian Phone</label><input className="input-field" value={form.guardianPhone} onChange={(e) => setForm({ ...form, guardianPhone: e.target.value })} /></div>
            <button type="submit" className="btn-primary w-full"><Save className="w-4 h-4" /> Save Changes</button>
          </form>
        </div>
      ) : (
        <div className="card p-6 text-sm text-amber-900 bg-amber-50 border-amber-200 flex flex-wrap items-center justify-between gap-4">
          <span>
            {error || 'No linked student profile found yet.'} Sign out and sign back in after restarting <strong>auth-service</strong> &amp; <strong>student-service</strong> to auto-link your profile.
          </span>
          <button onClick={retryLink} disabled={retrying} className="btn-secondary !py-1.5 !text-xs shrink-0">
            <RefreshCw className={`w-3.5 h-3.5 ${retrying ? 'animate-spin' : ''}`} /> {retrying ? 'Checking...' : 'Check Profile Link'}
          </button>
        </div>
      )}
    </DashboardLayout>
  );
};
