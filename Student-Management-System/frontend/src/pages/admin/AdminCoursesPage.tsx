import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Edit3, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Department, Faculty, Semester } from '../../types';
import { useToast } from '../../context/ToastContext';

const emptyCourseForm = {
  code: '', title: '', description: '', credits: 4, departmentId: '', semesterId: '',
  facultyId: '', maxCapacity: 60, internalMaxMarks: 40, externalMaxMarks: 60, active: true,
};

export const AdminCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [sems, setSems] = useState<Semester[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Course | null>(null);
  const [form, setForm] = useState(emptyCourseForm);
  const [deleteTarget, setDeleteTarget] = useState<Course | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [c, d, s, f] = await Promise.all([
        api.get<Course[]>('/api/courses'), api.get<Department[]>('/api/departments'),
        api.get<Semester[]>('/api/semesters'), api.get<Faculty[]>('/api/faculty'),
      ]);
      setCourses(c.data); setDepts(d.data); setSems(s.data); setFaculty(f.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const fac = faculty.find((f) => String(f.id) === form.facultyId);
    const payload = {
      code: form.code,
      title: form.title,
      description: form.description,
      credits: Number(form.credits),
      departmentId: Number(form.departmentId),
      semesterId: Number(form.semesterId),
      facultyId: fac?.id ?? null,
      facultyName: fac ? `${fac.firstName} ${fac.lastName}` : null,
      maxCapacity: Number(form.maxCapacity),
      internalMaxMarks: Number(form.internalMaxMarks),
      externalMaxMarks: Number(form.externalMaxMarks),
      active: form.active,
    };
    try {
      if (editing) {
        await api.put(`/api/courses/${editing.id}`, payload);
        showToast('Course updated successfully', 'success');
      } else {
        await api.post('/api/courses', payload);
        showToast('Course created', 'success');
      }
      setEditing(null);
      setForm(emptyCourseForm);
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const startEdit = (c: Course) => {
    setEditing(c);
    setForm({
      code: c.code,
      title: c.title,
      description: c.description || '',
      credits: c.credits,
      departmentId: String(c.department.id),
      semesterId: String(c.semester.id),
      facultyId: c.facultyId ? String(c.facultyId) : '',
      maxCapacity: c.maxCapacity,
      internalMaxMarks: c.internalMaxMarks,
      externalMaxMarks: c.externalMaxMarks,
      active: c.active,
    });
  };

  const toggleActive = async (c: Course) => {
    try {
      await api.put(`/api/courses/${c.id}`, {
        code: c.code, title: c.title, departmentId: c.department.id, semesterId: c.semester.id, active: !c.active,
      });
      showToast(`${c.code} set to ${!c.active ? 'OPEN' : 'CLOSED'}`, 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Course Management" subtitle="Configure courses, credits, availability, max marks limits, and assigned faculty">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card overflow-hidden">
          {loading ? <LoadingState /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Code</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Dept / Sem</th><th className="py-3 px-4">Marks</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Actions</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">{c.code}</td>
                      <td className="py-3 px-4"><p className="font-semibold">{c.title}</p><p className="text-xs text-slate-500">{c.facultyName || 'Unassigned'} · {c.credits} cr · cap {c.maxCapacity}</p></td>
                      <td className="py-3 px-4 text-xs text-slate-600"><div>{c.department.code}</div><div>{c.semester.name}</div></td>
                      <td className="py-3 px-4"><Badge variant="blue">{c.internalMaxMarks} + {c.externalMaxMarks}</Badge></td>
                      <td className="py-3 px-4">
                        <button onClick={() => toggleActive(c)} title="Toggle course availability">
                          <Badge variant={c.active ? 'green' : 'amber'}>{c.active ? 'OPEN' : 'CLOSED'}</Badge>
                        </button>
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                        <button onClick={() => startEdit(c)} className="text-slate-600 hover:bg-slate-100 p-1.5 rounded-lg" aria-label="Edit course"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => setDeleteTarget(c)} className="text-rose-500 hover:bg-rose-50 p-1.5 rounded-lg" aria-label="Delete course"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form onSubmit={handleSubmit} className="card p-5 space-y-3 h-fit">
          <div className="flex items-center justify-between">
            <h3 className="font-bold text-slate-900 flex items-center gap-2">
              {editing ? <><Edit3 className="w-4 h-4 text-brand-600" /> Edit Course</> : <><Plus className="w-4 h-4 text-brand-600" /> Add Course</>}
            </h3>
            {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyCourseForm); }}><X className="w-4 h-4 text-slate-400" /></button>}
          </div>
          <input required disabled={!!editing} placeholder="Code (e.g. CS504)" className="input-field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input required placeholder="Course Title" className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <textarea rows={2} placeholder="Course Description" className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
          <select required disabled={!!editing} className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
            <option value="">Select Department</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select required disabled={!!editing} className="input-field" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
            <option value="">Select Semester</option>
            {sems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input-field" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
            <option value="">Assign Faculty (optional)</option>
            {faculty.map((f) => <option key={f.id} value={f.id}>{f.firstName} {f.lastName}</option>)}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label">Credits</label><input type="number" min={1} className="input-field" value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} /></div>
            <div><label className="label">Max Capacity</label><input type="number" min={1} className="input-field" value={form.maxCapacity} onChange={(e) => setForm({ ...form, maxCapacity: Number(e.target.value) })} /></div>
            <div><label className="label">Int Max</label><input type="number" className="input-field" value={form.internalMaxMarks} onChange={(e) => setForm({ ...form, internalMaxMarks: Number(e.target.value) })} /></div>
            <div><label className="label">Ext Max</label><input type="number" className="input-field" value={form.externalMaxMarks} onChange={(e) => setForm({ ...form, externalMaxMarks: Number(e.target.value) })} /></div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} />
            Open for Enrollment
          </label>
          <button type="submit" className="btn-primary w-full">{editing ? 'Save Changes' : 'Create Course'}</button>
        </form>
      </div>

      <ConfirmModal
        open={!!deleteTarget}
        title="Delete Course"
        message={`Are you sure you want to delete ${deleteTarget?.code} – ${deleteTarget?.title}?`}
        onConfirm={async () => {
          if (!deleteTarget) return;
          try { await api.delete(`/api/courses/${deleteTarget.id}`); showToast('Course deleted'); setDeleteTarget(null); load(); }
          catch (err) { showToast(getErrorMessage(err), 'error'); }
        }}
        onCancel={() => setDeleteTarget(null)}
      />
    </DashboardLayout>
  );
};
