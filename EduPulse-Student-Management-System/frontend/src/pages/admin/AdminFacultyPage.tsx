import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Link2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Department, Faculty, FacultyAssignment } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminFacultyPage: React.FC = () => {
  const { showToast } = useToast();
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [delTarget, setDelTarget] = useState<Faculty | null>(null);
  const [form, setForm] = useState({ employeeCode: '', firstName: '', lastName: '', email: '', phone: '', designation: 'Assistant Professor', departmentId: '', specialization: '', officeRoom: '' });
  const [assignForm, setAssignForm] = useState({ facultyId: '', courseId: '', section: 'A' });

  const load = async () => {
    setLoading(true);
    try {
      const [f, d, c, a] = await Promise.all([
        api.get<Faculty[]>('/api/faculty'),
        api.get<Department[]>('/api/departments'),
        api.get<Course[]>('/api/courses'),
        api.get<FacultyAssignment[]>('/api/faculty/assignments'),
      ]);
      setFaculty(f.data); setDepts(d.data); setCourses(c.data); setAssignments(a.data);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const createFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    const dept = depts.find((d) => String(d.id) === form.departmentId);
    try {
      await api.post('/api/faculty', { ...form, departmentId: dept?.id, departmentName: dept?.name });
      showToast('Faculty member added', 'success');
      setForm({ employeeCode: '', firstName: '', lastName: '', email: '', phone: '', designation: 'Assistant Professor', departmentId: '', specialization: '', officeRoom: '' });
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const assignCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => String(c.id) === assignForm.courseId);
    if (!course) return;
    try {
      await api.post('/api/faculty/assignments', {
        facultyId: Number(assignForm.facultyId),
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        semesterId: course.semester.id,
        section: assignForm.section,
      });
      showToast('Course assigned to faculty', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Faculty Management" subtitle="Manage faculty profiles and course assignments">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card overflow-hidden">
            {loading ? <LoadingState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                    <tr><th className="py-3 px-4">Code</th><th className="py-3 px-4">Faculty</th><th className="py-3 px-4">Department</th><th className="py-3 px-4">Status</th><th className="py-3 px-4"></th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faculty.map((f) => (
                      <tr key={f.id}>
                        <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">{f.employeeCode}</td>
                        <td className="py-3 px-4"><p className="font-semibold">{f.firstName} {f.lastName}</p><p className="text-xs text-slate-500">{f.designation} · {f.email}</p></td>
                        <td className="py-3 px-4 text-slate-600">{f.departmentName || '—'}</td>
                        <td className="py-3 px-4"><Badge variant="green">{f.status}</Badge></td>
                        <td className="py-3 px-4 text-right"><button onClick={() => setDelTarget(f)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg"><Trash2 className="w-4 h-4" /></button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-3">Active Faculty–Course Assignments</h3>
            <div className="grid sm:grid-cols-2 gap-3">
              {assignments.map((a) => {
                const f = faculty.find((x) => x.id === a.facultyId);
                return (
                  <div key={a.id} className="p-3 rounded-xl border border-slate-200 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold">{a.courseCode} – {a.courseTitle}</p>
                      <p className="text-xs text-slate-500">{f ? `${f.firstName} ${f.lastName}` : `Faculty #${a.facultyId}`} · Sec {a.section}</p>
                    </div>
                    <button onClick={async () => { await api.delete(`/api/faculty/assignments/${a.id}`); showToast('Assignment removed'); load(); }} className="text-rose-500 hover:text-rose-700 text-xs font-semibold">Remove</button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <form onSubmit={createFaculty} className="card p-5 space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><Plus className="w-4 h-4 text-brand-600" /> Add Faculty</h3>
            <input required placeholder="Employee Code (e.g. FAC003)" className="input-field" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="First Name" className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <input required placeholder="Last Name" className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <input required type="email" placeholder="Email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input placeholder="Designation" className="input-field" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            <select className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Select Department</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <input placeholder="Specialization" className="input-field" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            <button type="submit" className="btn-primary w-full">Create Faculty</button>
          </form>

          <form onSubmit={assignCourse} className="card p-5 space-y-3">
            <h3 className="font-bold text-slate-900 flex items-center gap-2"><Link2 className="w-4 h-4 text-brand-600" /> Assign Course</h3>
            <select required className="input-field" value={assignForm.facultyId} onChange={(e) => setAssignForm({ ...assignForm, facultyId: e.target.value })}>
              <option value="">Select Faculty</option>
              {faculty.map((f) => <option key={f.id} value={f.id}>{f.firstName} {f.lastName}</option>)}
            </select>
            <select required className="input-field" value={assignForm.courseId} onChange={(e) => setAssignForm({ ...assignForm, courseId: e.target.value })}>
              <option value="">Select Course</option>
              {courses.map((c) => <option key={c.id} value={c.id}>{c.code} – {c.title}</option>)}
            </select>
            <input placeholder="Section (e.g. A)" className="input-field" value={assignForm.section} onChange={(e) => setAssignForm({ ...assignForm, section: e.target.value })} />
            <button type="submit" className="btn-primary w-full">Assign Faculty</button>
          </form>
        </div>
      </div>

      <ConfirmModal open={!!delTarget} title="Delete Faculty" message={`Remove ${delTarget?.firstName} ${delTarget?.lastName}?`}
        onConfirm={async () => { if (!delTarget) return; await api.delete(`/api/faculty/${delTarget.id}`); setDelTarget(null); showToast('Faculty deleted'); load(); }}
        onCancel={() => setDelTarget(null)} />
    </DashboardLayout>
  );
};
