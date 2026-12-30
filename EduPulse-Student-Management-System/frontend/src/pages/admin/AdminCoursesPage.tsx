import React, { useEffect, useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Department, Faculty, Semester } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminCoursesPage: React.FC = () => {
  const { showToast } = useToast();
  const [courses, setCourses] = useState<Course[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [sems, setSems] = useState<Semester[]>([]);
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ code: '', title: '', description: '', credits: 4, departmentId: '', semesterId: '', facultyId: '', maxCapacity: 60, internalMaxMarks: 40, externalMaxMarks: 60 });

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

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const fac = faculty.find((f) => String(f.id) === form.facultyId);
    try {
      await api.post('/api/courses', {
        ...form,
        departmentId: Number(form.departmentId),
        semesterId: Number(form.semesterId),
        facultyId: fac?.id ?? null,
        facultyName: fac ? `${fac.firstName} ${fac.lastName}` : null,
      });
      setForm({ code: '', title: '', description: '', credits: 4, departmentId: '', semesterId: '', facultyId: '', maxCapacity: 60, internalMaxMarks: 40, externalMaxMarks: 60 });
      showToast('Course created', 'success'); load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Course Management" subtitle="Configure courses, credits, max marks limits and assigned faculty">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 card overflow-hidden">
          {loading ? <LoadingState /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Code</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Dept / Sem</th><th className="py-3 px-4">Marks</th><th className="py-3 px-4"></th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {courses.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">{c.code}</td>
                      <td className="py-3 px-4"><p className="font-semibold">{c.title}</p><p className="text-xs text-slate-500">{c.facultyName || 'Unassigned'} · {c.credits} credits</p></td>
                      <td className="py-3 px-4 text-xs text-slate-600"><div>{c.department.code}</div><div>{c.semester.name}</div></td>
                      <td className="py-3 px-4"><Badge variant="blue">{c.internalMaxMarks} + {c.externalMaxMarks}</Badge></td>
                      <td className="py-3 px-4 text-right">
                        <button onClick={async () => { try { await api.delete(`/api/courses/${c.id}`); showToast('Course deleted'); load(); } catch (err) { showToast(getErrorMessage(err), 'error'); } }} className="text-rose-500 hover:text-rose-700 p-1.5"><Trash2 className="w-4 h-4" /></button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <form onSubmit={handleAdd} className="card p-5 space-y-3 h-fit">
          <h3 className="font-bold text-slate-900 flex items-center gap-2"><Plus className="w-4 h-4 text-brand-600" /> Add Course</h3>
          <input required placeholder="Code (e.g. CS504)" className="input-field" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value })} />
          <input required placeholder="Course Title" className="input-field" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
          <select required className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
            <option value="">Select Department</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select required className="input-field" value={form.semesterId} onChange={(e) => setForm({ ...form, semesterId: e.target.value })}>
            <option value="">Select Semester</option>
            {sems.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
          </select>
          <select className="input-field" value={form.facultyId} onChange={(e) => setForm({ ...form, facultyId: e.target.value })}>
            <option value="">Assign Faculty (optional)</option>
            {faculty.map((f) => <option key={f.id} value={f.id}>{f.firstName} {f.lastName}</option>)}
          </select>
          <div className="grid grid-cols-3 gap-2">
            <div><label className="label">Credits</label><input type="number" min={1} className="input-field" value={form.credits} onChange={(e) => setForm({ ...form, credits: Number(e.target.value) })} /></div>
            <div><label className="label">Int Max</label><input type="number" className="input-field" value={form.internalMaxMarks} onChange={(e) => setForm({ ...form, internalMaxMarks: Number(e.target.value) })} /></div>
            <div><label className="label">Ext Max</label><input type="number" className="input-field" value={form.externalMaxMarks} onChange={(e) => setForm({ ...form, externalMaxMarks: Number(e.target.value) })} /></div>
          </div>
          <button type="submit" className="btn-primary w-full">Create Course</button>
        </form>
      </div>
    </DashboardLayout>
  );
};
