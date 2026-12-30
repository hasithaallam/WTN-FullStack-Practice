import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Edit3, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, EmptyState, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Department, Student } from '../../types';
import { useToast } from '../../context/ToastContext';

const emptyForm = {
  rollNumber: '', firstName: '', lastName: '', email: '', phone: '',
  departmentId: '', departmentName: '', program: 'B.Tech', currentSemester: 1, batchYear: 2026, status: 'ACTIVE',
};

export const AdminStudentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [sRes, dRes] = await Promise.all([
        api.get('/api/students', { params: { q: q || undefined, status: statusFilter || undefined, page, size: 8, sortBy: 'id', direction: 'asc' } }),
        api.get<Department[]>('/api/departments'),
      ]);
      setStudents(sRes.data.content || []);
      setTotalPages(Math.max(1, sRes.data.totalPages || 1));
      setDepts(dRes.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [page, statusFilter]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      rollNumber: s.rollNumber, firstName: s.firstName, lastName: s.lastName, email: s.email,
      phone: s.phone || '', departmentId: s.departmentId ? String(s.departmentId) : '',
      departmentName: s.departmentName || '', program: s.program, currentSemester: s.currentSemester,
      batchYear: s.batchYear, status: s.status,
    });
    setModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const dept = depts.find((d) => String(d.id) === form.departmentId);
    const payload = {
      ...form,
      departmentId: dept ? dept.id : null,
      departmentName: dept ? dept.name : form.departmentName,
      currentSemester: Number(form.currentSemester),
      batchYear: Number(form.batchYear),
    };
    try {
      if (editing) {
        await api.put(`/api/students/${editing.id}`, payload);
        showToast('Student updated successfully', 'success');
      } else {
        await api.post('/api/students', payload);
        showToast('Student created successfully', 'success');
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    try {
      await api.delete(`/api/students/${deleteTarget.id}`);
      showToast('Student deleted', 'success');
      setDeleteTarget(null);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  return (
    <DashboardLayout title="Student Management" subtitle="Create, filter, search, update and manage student academic records">
      <div className="card p-4 mb-5 flex flex-wrap items-center gap-3 justify-between">
        <div className="flex flex-wrap items-center gap-3 flex-1 min-w-[260px]">
          <div className="relative flex-1 max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input-field pl-9"
              placeholder="Search name, roll no, or email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setPage(0); load(); } }}
            />
          </div>
          <select className="input-field !w-auto" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="GRADUATED">GRADUATED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
          <button onClick={() => { setPage(0); load(); }} className="btn-secondary">Search</button>
        </div>
        <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Student</button>
      </div>

      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : students.length === 0 ? (
          <EmptyState title="No students found" subtitle="Try adjusting your filters or add a new student." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-wider text-slate-500 border-b">
                <tr>
                  <th className="py-3 px-4">Roll No</th>
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Department</th>
                  <th className="py-3 px-4">Sem / Batch</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono text-xs font-semibold text-brand-700">{s.rollNumber}</td>
                    <td className="py-3 px-4"><p className="font-semibold text-slate-900">{s.fullName}</p><p className="text-xs text-slate-500">{s.email}</p></td>
                    <td className="py-3 px-4 text-slate-600">{s.departmentName || '—'}</td>
                    <td className="py-3 px-4 text-slate-600">Sem {s.currentSemester} · {s.batchYear}</td>
                    <td className="py-3 px-4"><Badge variant={s.status === 'ACTIVE' ? 'green' : 'amber'}>{s.status}</Badge></td>
                    <td className="py-3 px-4 text-right space-x-1.5">
                      <button onClick={() => openEdit(s)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-600" aria-label="Edit student"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={() => setDeleteTarget(s)} className="p-2 rounded-lg hover:bg-rose-50 text-rose-600" aria-label="Delete student"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="px-4 py-3 border-t bg-slate-50 flex items-center justify-between text-xs text-slate-600">
          <span>Page {page + 1} of {totalPages}</span>
          <div className="space-x-2">
            <button disabled={page === 0} onClick={() => setPage(page - 1)} className="btn-secondary !py-1 !px-3">Prev</button>
            <button disabled={page + 1 >= totalPages} onClick={() => setPage(page + 1)} className="btn-secondary !py-1 !px-3">Next</button>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleSave} className="card max-w-2xl w-full p-6 max-h-[90vh] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">{editing ? 'Edit Student' : 'Add New Student'}</h3>
              <button type="button" onClick={() => setModalOpen(false)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <div className="grid sm:grid-cols-2 gap-4">
              <div><label className="label">Roll Number</label><input required disabled={!!editing} className="input-field" value={form.rollNumber} onChange={(e) => setForm({ ...form, rollNumber: e.target.value })} /></div>
              <div><label className="label">Email</label><input type="email" required disabled={!!editing} className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
              <div><label className="label">First Name</label><input required className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} /></div>
              <div><label className="label">Last Name</label><input required className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} /></div>
              <div><label className="label">Phone</label><input className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
              <div><label className="label">Department</label>
                <select className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
                  <option value="">Select department</option>
                  {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </select>
              </div>
              <div><label className="label">Program</label><input className="input-field" value={form.program} onChange={(e) => setForm({ ...form, program: e.target.value })} /></div>
              <div><label className="label">Current Semester</label><input type="number" min={1} max={12} className="input-field" value={form.currentSemester} onChange={(e) => setForm({ ...form, currentSemester: Number(e.target.value) })} /></div>
              <div><label className="label">Batch Year</label><input type="number" min={2000} max={2100} className="input-field" value={form.batchYear} onChange={(e) => setForm({ ...form, batchYear: Number(e.target.value) })} /></div>
              <div><label className="label">Status</label>
                <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                  <option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option><option value="GRADUATED">GRADUATED</option><option value="SUSPENDED">SUSPENDED</option>
                </select>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" className="btn-primary">{editing ? 'Save Changes' : 'Create Student'}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Student"
        message={`Are you sure you want to remove ${deleteTarget?.fullName} (${deleteTarget?.rollNumber})?`}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};
