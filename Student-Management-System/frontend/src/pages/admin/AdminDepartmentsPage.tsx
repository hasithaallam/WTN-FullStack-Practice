import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, X, Users, GraduationCap } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Department, Faculty } from '../../types';
import { useToast } from '../../context/ToastContext';

const emptyForm = { code: '', name: '', headOfDepartment: '', description: '', active: true };

export const AdminDepartmentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [depts, setDepts] = useState<Department[]>([]);
  const [studentCounts, setStudentCounts] = useState<Record<string, number>>({});
  const [facultyCounts, setFacultyCounts] = useState<Record<number, number>>({});
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Department | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Department | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [dRes, sRes, fRes] = await Promise.allSettled([
        api.get<Department[]>('/api/departments'),
        api.get<{ byDepartment: Record<string, number> }>('/api/students/summary'),
        api.get<Faculty[]>('/api/faculty'),
      ]);
      if (dRes.status === 'fulfilled') setDepts(dRes.value.data);
      else showToast(getErrorMessage(dRes.reason), 'error');
      if (sRes.status === 'fulfilled') setStudentCounts(sRes.value.data.byDepartment || {});
      if (fRes.status === 'fulfilled') {
        const fc: Record<number, number> = {};
        fRes.value.data.forEach((f) => {
          if (f.departmentId) fc[f.departmentId] = (fc[f.departmentId] || 0) + 1;
        });
        setFacultyCounts(fc);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editing) {
        await api.put(`/api/departments/${editing.id}`, form);
        showToast('Department updated successfully', 'success');
      } else {
        await api.post('/api/departments', form);
        showToast('Department added successfully', 'success');
      }
      setEditing(null);
      setForm(emptyForm);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const startEdit = (d: Department) => {
    setEditing(d);
    setForm({
      code: d.code,
      name: d.name,
      headOfDepartment: d.headOfDepartment || '',
      description: d.description || '',
      active: d.active,
    });
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/departments/${deleteTarget.id}`);
      showToast('Department deleted', 'success');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Department Management" subtitle="Manage academic departments, HoDs, and live student/faculty counts">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 grid sm:grid-cols-2 gap-4 content-start">
          {loading ? <LoadingState /> : depts.map((d) => (
            <div key={d.id} className="card p-5 space-y-3">
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">{d.code}</span>
                <div className="flex items-center gap-1.5">
                  <Badge variant={d.active ? 'green' : 'amber'}>{d.active ? 'ACTIVE' : 'INACTIVE'}</Badge>
                  <button onClick={() => startEdit(d)} className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100" aria-label="Edit department">
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button onClick={() => setDeleteTarget(d)} className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50" aria-label="Delete department">
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div>
                <h3 className="font-bold text-slate-900">{d.name}</h3>
                <p className="text-xs text-slate-600 mt-1">{d.description || 'Academic department'}</p>
              </div>
              <div className="flex items-center gap-4 text-xs text-slate-600 pt-1 border-t">
                <span className="inline-flex items-center gap-1 font-semibold">
                  <GraduationCap className="w-3.5 h-3.5 text-brand-600" /> {studentCounts[d.name] ?? 0} Students
                </span>
                <span className="inline-flex items-center gap-1 font-semibold">
                  <Users className="w-3.5 h-3.5 text-sky-600" /> {facultyCounts[d.id] ?? 0} Faculty
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-500">HoD: {d.headOfDepartment || 'TBA'}</p>
            </div>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="card p-5 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              {editing ? <><Edit3 className="w-4 h-4 text-brand-600" /> Edit Department</> : <><Plus className="w-4 h-4 text-brand-600" /> Add Department</>}
            </h3>
            {editing && (
              <button type="button" onClick={() => { setEditing(null); setForm(emptyForm); }} className="text-slate-400 hover:text-slate-600">
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
          <input required disabled={!!editing} placeholder="Code (e.g. MECH)" className="input-field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input required placeholder="Department Name" className="input-field" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
          <input placeholder="Head of Department" className="input-field" value={form.headOfDepartment} onChange={(e) => setForm({ ...form, headOfDepartment: e.target.value })} />
          <textarea rows={3} placeholder="Description" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          {editing && (
            <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
              <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
              Department Active
            </label>
          )}
          <button type="submit" className="btn-primary w-full">{editing ? 'Save Changes' : 'Create Department'}</button>
        </form>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Department"
        message={`Are you sure you want to delete ${deleteTarget?.name} (${deleteTarget?.code})? Make sure no active courses depend on it.`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};
