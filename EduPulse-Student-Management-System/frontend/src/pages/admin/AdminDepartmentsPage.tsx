import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Department } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminDepartmentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: '', name: '', headOfDepartment: '', description: '' });

  const load = async () => {
    setLoading(true);
    try { const { data } = await api.get<Department[]>('/api/departments'); setDepts(data); }
    catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/departments', form);
      setForm({ code: '', name: '', headOfDepartment: '', description: '' });
      showToast('Department added', 'success'); load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Department Management" subtitle="Academic departments and heads of department">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 content-start">
          {loading ? <LoadingState /> : depts.map((d) => (
            <div key={d.id} className="card p-5 space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">{d.code}</span>
                <div className="flex items-center gap-2">
                  <Badge variant={d.active ? 'green' : 'amber'}>{d.active ? 'ACTIVE' : 'INACTIVE'}</Badge>
                  <button onClick={async () => { try { await api.delete(`/api/departments/${d.id}`); showToast('Department deleted'); load(); } catch (err) { showToast(getErrorMessage(err), 'error'); } }} className="text-rose-500 hover:text-rose-700"><Trash2 className="w-4 h-4" /></button>
                </div>
              </div>
              <h3 className="font-bold text-slate-900">{d.name}</h3>
              <p className="text-xs text-slate-600">{d.description || 'Academic department'}</p>
              <p className="text-xs font-semibold text-slate-500 pt-1">HoD: {d.headOfDepartment || 'TBA'}</p>
            </div>
          ))}
        </div>
        <form onSubmit={handleAdd} className="card p-5 space-y-3 h-fit">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Plus className="w-4 h-4 text-brand-600" /> Add Department</h3>
          <input required placeholder="Code (e.g. MECH)" className="input-field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input required placeholder="Department Name" className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Head of Department" className="input-field" value={form.headOfDepartment} onChange={(e) => setForm({ ...form, headOfDepartment: e.target.value })} />
          <textarea rows={3} placeholder="Description" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <button type="submit" className="btn-primary w-full">Create Department</button>
        </form>
      </div>
    </DashboardLayout>
  );
};
