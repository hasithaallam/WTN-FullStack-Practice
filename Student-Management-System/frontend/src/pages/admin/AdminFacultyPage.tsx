import React, { useEffect, useState } from 'react';
import { Plus, Trash2, Link2, Edit3, KeyRound, Eye, EyeOff, X } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Department, Faculty, FacultyAssignment } from '../../types';
import { useToast } from '../../context/ToastContext';

const emptyFacultyForm = {
  employeeCode: '', firstName: '', lastName: '', email: '', phone: '',
  designation: 'Assistant Professor', departmentId: '', specialization: '', officeRoom: '',
  status: 'ACTIVE', createLogin: true, password: '',
};

export const AdminFacultyPage: React.FC = () => {
  const { showToast } = useToast();
  const [faculty, setFaculty] = useState<Faculty[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [delTarget, setDelTarget] = useState<Faculty | null>(null);
  const [editing, setEditing] = useState<Faculty | null>(null);
  const [form, setForm] = useState(emptyFacultyForm);
  const [showPw, setShowPw] = useState(false);
  const [assignForm, setAssignForm] = useState({ facultyId: '', courseId: '', section: 'A' });
  const [loginTarget, setLoginTarget] = useState<Faculty | null>(null);
  const [loginPw, setLoginPw] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [creatingLogin, setCreatingLogin] = useState(false);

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

  const linkFacultyAccount = async (fac: Faculty, password: string) => {
    const authRes = await api.post('/api/auth/users', {
      fullName: `${fac.firstName} ${fac.lastName}`.trim(),
      email: fac.email,
      password,
      role: 'FACULTY',
      profileId: fac.id,
    });
    const authUserId: number = authRes.data.id;
    await api.patch(`/api/faculty/${fac.id}/user`, { userId: authUserId });
    return authUserId;
  };

  const submitFaculty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && form.createLogin && form.password.length < 6) {
      return showToast('Initial login password must be at least 6 characters.', 'error');
    }
    const dept = depts.find((d) => String(d.id) === form.departmentId);
    const payload = {
      employeeCode: form.employeeCode,
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      designation: form.designation,
      specialization: form.specialization,
      officeRoom: form.officeRoom,
      departmentId: dept?.id ?? null,
      departmentName: dept?.name ?? null,
      status: form.status,
    };
    try {
      if (editing) {
        await api.put(`/api/faculty/${editing.id}`, payload);
        showToast('Faculty updated successfully', 'success');
      } else {
        const { data: created } = await api.post<Faculty>('/api/faculty', payload);
        if (form.createLogin) {
          try {
            const authUserId = await linkFacultyAccount(created, form.password);
            showToast(`Faculty created & linked to login #${authUserId}!`, 'success');
          } catch (authErr) {
            showToast(`Faculty created, but login failed: ${getErrorMessage(authErr)}. Use "Create Login" on the row.`, 'error');
          }
        } else {
          showToast('Faculty member added', 'success');
        }
      }
      setEditing(null);
      setForm(emptyFacultyForm);
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const startEdit = (f: Faculty) => {
    setEditing(f);
    setForm({
      employeeCode: f.employeeCode,
      firstName: f.firstName,
      lastName: f.lastName,
      email: f.email,
      phone: f.phone || '',
      designation: f.designation || 'Assistant Professor',
      departmentId: f.departmentId ? String(f.departmentId) : '',
      specialization: f.specialization || '',
      officeRoom: f.officeRoom || '',
      status: f.status || 'ACTIVE',
      createLogin: false,
      password: '',
    });
  };

  const handleCreateLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginTarget) return;
    if (loginPw.length < 6) return showToast('Password must be at least 6 characters.', 'error');
    setCreatingLogin(true);
    try {
      const uid = await linkFacultyAccount(loginTarget, loginPw);
      showToast(`Login account #${uid} linked to ${loginTarget.employeeCode}!`, 'success');
      setLoginTarget(null);
      setLoginPw('');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreatingLogin(false);
    }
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
    <DashboardLayout title="Faculty Management" subtitle="Add, edit, link login accounts, and assign faculty to courses">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="card overflow-hidden">
            {loading ? <LoadingState /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                    <tr><th className="py-3 px-4">Code</th><th className="py-3 px-4">Faculty</th><th className="py-3 px-4">Department</th><th className="py-3 px-4">Login</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Actions</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {faculty.map((f) => (
                      <tr key={f.id}>
                        <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">{f.employeeCode}</td>
                        <td className="py-3 px-4"><p className="font-semibold">{f.firstName} {f.lastName}</p><p className="text-xs text-slate-500">{f.designation} · {f.email}</p></td>
                        <td className="py-3 px-4 text-slate-600">{f.departmentName || '—'}</td>
                        <td className="py-3 px-4">
                          {f.userId ? (
                            <Badge variant="blue">Linked #{f.userId}</Badge>
                          ) : (
                            <button
                              onClick={() => { setLoginTarget(f); setLoginPw(''); setShowLoginPw(false); }}
                              className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                            >
                              <KeyRound className="w-3 h-3" /> Create Login
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4"><Badge variant={f.status === 'ACTIVE' ? 'green' : 'amber'}>{f.status}</Badge></td>
                        <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                          <button onClick={() => startEdit(f)} className="text-slate-600 p-1.5 hover:bg-slate-100 rounded-lg" aria-label="Edit faculty"><Edit3 className="w-4 h-4" /></button>
                          <button onClick={() => setDelTarget(f)} className="text-rose-600 p-1.5 hover:bg-rose-50 rounded-lg" aria-label="Delete faculty"><Trash2 className="w-4 h-4" /></button>
                        </td>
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
          <form onSubmit={submitFaculty} className="card p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 flex items-center gap-2">
                {editing ? <><Edit3 className="w-4 h-4 text-brand-600" /> Edit Faculty</> : <><Plus className="w-4 h-4 text-brand-600" /> Add Faculty</>}
              </h3>
              {editing && <button type="button" onClick={() => { setEditing(null); setForm(emptyFacultyForm); }}><X className="w-4 h-4 text-slate-400" /></button>}
            </div>
            <input required disabled={!!editing} placeholder="Employee Code (e.g. FAC006)" className="input-field" value={form.employeeCode} onChange={(e) => setForm({ ...form, employeeCode: e.target.value })} />
            <div className="grid grid-cols-2 gap-2">
              <input required placeholder="First Name" className="input-field" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <input required placeholder="Last Name" className="input-field" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <input required disabled={!!editing} type="email" placeholder="Email" className="input-field" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            <input placeholder="Phone" className="input-field" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
            <input placeholder="Designation" className="input-field" value={form.designation} onChange={(e) => setForm({ ...form, designation: e.target.value })} />
            <select className="input-field" value={form.departmentId} onChange={(e) => setForm({ ...form, departmentId: e.target.value })}>
              <option value="">Select Department</option>
              {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
            </select>
            <input placeholder="Specialization" className="input-field" value={form.specialization} onChange={(e) => setForm({ ...form, specialization: e.target.value })} />
            <input placeholder="Office Room" className="input-field" value={form.officeRoom} onChange={(e) => setForm({ ...form, officeRoom: e.target.value })} />
            {editing && (
              <select className="input-field" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value })}>
                <option value="ACTIVE">ACTIVE</option><option value="INACTIVE">INACTIVE</option>
              </select>
            )}
            {!editing && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3 space-y-2">
                <label className="flex items-center gap-2 text-xs font-semibold text-slate-800 cursor-pointer">
                  <input type="checkbox" checked={form.createLogin} onChange={(e) => setForm({ ...form, createLogin: e.target.checked })} />
                  Create &amp; link Faculty login account
                </label>
                {form.createLogin && (
                  <div className="relative">
                    <input type={showPw ? 'text' : 'password'} required={form.createLogin} minLength={6} className="input-field pr-10" placeholder="Initial password (min 6)" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
                    <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
                  </div>
                )}
              </div>
            )}
            <button type="submit" className="btn-primary w-full">{editing ? 'Save Changes' : 'Create Faculty'}</button>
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

      {loginTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateLogin} className="card max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Create Faculty Login</h3>
              <button type="button" onClick={() => setLoginTarget(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-600">Create &amp; link login for <strong>{loginTarget.firstName} {loginTarget.lastName}</strong> ({loginTarget.email}).</p>
            <div className="relative">
              <input type={showLoginPw ? 'text' : 'password'} required minLength={6} className="input-field pr-10" placeholder="Initial password (min 6)" value={loginPw} onChange={(e) => setLoginPw(e.target.value)} />
              <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLoginTarget(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={creatingLogin} className="btn-primary"><KeyRound className="w-4 h-4" /> {creatingLogin ? 'Linking...' : 'Create & Link'}</button>
            </div>
          </form>
        </div>
      )}

      <ConfirmModal open={!!delTarget} title="Delete Faculty" message={`Remove ${delTarget?.firstName} ${delTarget?.lastName}?`}
        onConfirm={async () => { if (!delTarget) return; await api.delete(`/api/faculty/${delTarget.id}`); setDelTarget(null); showToast('Faculty deleted'); load(); }}
        onCancel={() => setDelTarget(null)} />
    </DashboardLayout>
  );
};
