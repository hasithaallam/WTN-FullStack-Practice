import React, { useEffect, useState } from 'react';
import { Plus, Search, Trash2, Edit3, X, KeyRound, Eye, EyeOff, Power, RotateCcw } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, ConfirmModal, EmptyState, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Department, Student } from '../../types';
import { useToast } from '../../context/ToastContext';

const emptyForm = {
  rollNumber: '', firstName: '', lastName: '', email: '', phone: '',
  departmentId: '', departmentName: '', program: 'B.Tech', currentSemester: 1, batchYear: 2026, status: 'ACTIVE',
  createLogin: true, password: '',
};

export const AdminStudentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [students, setStudents] = useState<Student[]>([]);
  const [depts, setDepts] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState('');
  const [deptFilter, setDeptFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [semFilter, setSemFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Student | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<Student | null>(null);
  const [loginTarget, setLoginTarget] = useState<Student | null>(null);
  const [loginPw, setLoginPw] = useState('');
  const [showLoginPw, setShowLoginPw] = useState(false);
  const [creatingLogin, setCreatingLogin] = useState(false);

  const load = async (override?: { page?: number; q?: string; deptId?: string; year?: string; sem?: string; status?: string }) => {
    setLoading(true);
    const activeQ = override?.q ?? q;
    const activeDept = override?.deptId ?? deptFilter;
    const activeYear = override?.year ?? yearFilter;
    const activeSem = override?.sem ?? semFilter;
    const activeStatus = override?.status ?? statusFilter;
    const activePage = override?.page ?? page;
    try {
      const [sRes, dRes] = await Promise.all([
        api.get('/api/students', {
          params: {
            q: activeQ.trim() || undefined,
            departmentId: activeDept ? Number(activeDept) : undefined,
            batchYear: activeYear ? Number(activeYear) : undefined,
            semester: activeSem ? Number(activeSem) : undefined,
            status: activeStatus || undefined,
            page: activePage,
            size: 8,
            sortBy: 'id',
            direction: 'asc',
          },
        }),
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

  useEffect(() => { load(); }, [page, deptFilter, yearFilter, semFilter, statusFilter]);

  const resetFilters = () => {
    setQ('');
    setDeptFilter('');
    setYearFilter('');
    setSemFilter('');
    setStatusFilter('');
    setPage(0);
    load({ page: 0, q: '', deptId: '', year: '', sem: '', status: '' });
  };

  const openCreate = () => { setEditing(null); setForm(emptyForm); setShowPw(false); setModalOpen(true); };
  const openEdit = (s: Student) => {
    setEditing(s);
    setForm({
      rollNumber: s.rollNumber, firstName: s.firstName, lastName: s.lastName, email: s.email,
      phone: s.phone || '', departmentId: s.departmentId ? String(s.departmentId) : '',
      departmentName: s.departmentName || '', program: s.program, currentSemester: s.currentSemester,
      batchYear: s.batchYear, status: s.status, createLogin: false, password: '',
    });
    setModalOpen(true);
  };

  const linkAuthAccount = async (student: Student, password: string) => {
    const authRes = await api.post('/api/auth/users', {
      fullName: student.fullName || `${student.firstName} ${student.lastName}`.trim(),
      email: student.email,
      password,
      role: 'STUDENT',
      profileId: student.id,
    });
    const authUserId: number = authRes.data.id;
    await api.patch(`/api/students/${student.id}/user`, { userId: authUserId });
    return authUserId;
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing && form.createLogin && form.password.length < 6) {
      return showToast('Login password must be at least 6 characters.', 'error');
    }
    setSaving(true);
    const dept = depts.find((d) => String(d.id) === form.departmentId);
    const payload = {
      rollNumber: form.rollNumber,
      firstName: form.firstName,
      lastName: form.lastName,
      email: form.email,
      phone: form.phone,
      departmentId: dept ? dept.id : null,
      departmentName: dept ? dept.name : form.departmentName,
      program: form.program,
      currentSemester: Number(form.currentSemester),
      batchYear: Number(form.batchYear),
      status: form.status,
    };
    try {
      if (editing) {
        await api.put(`/api/students/${editing.id}`, payload);
        if (editing.userId && editing.status !== form.status && (form.status === 'ACTIVE' || form.status === 'INACTIVE' || form.status === 'SUSPENDED')) {
          try {
            await api.patch(`/api/auth/users/${editing.userId}/status`, { active: form.status === 'ACTIVE' });
          } catch (syncErr) {
            showToast(`Student updated, but login status sync failed: ${getErrorMessage(syncErr)}`, 'error');
          }
        }
        showToast('Student updated successfully', 'success');
      } else {
        const { data: created } = await api.post<Student>('/api/students', payload);
        if (form.createLogin) {
          try {
            const authUserId = await linkAuthAccount(created, form.password);
            showToast(`Student created & linked to login account #${authUserId}!`, 'success');
          } catch (authErr) {
            showToast(
              `Student profile created (${created.rollNumber}), but login account failed: ${getErrorMessage(authErr)}. Use "Create Login" on the row to retry.`,
              'error'
            );
          }
        } else {
          showToast('Student profile created (without login account)', 'success');
        }
      }
      setModalOpen(false);
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (s: Student) => {
    const nextStatus = s.status === 'ACTIVE' ? 'INACTIVE' : 'ACTIVE';
    try {
      await api.put(`/api/students/${s.id}`, { status: nextStatus });
      if (s.userId) {
        try {
          await api.patch(`/api/auth/users/${s.userId}/status`, { active: nextStatus === 'ACTIVE' });
          showToast(`${s.fullName} set to ${nextStatus} (login account synced)`, 'success');
        } catch (syncErr) {
          showToast(`Student set to ${nextStatus}, but auth account sync failed: ${getErrorMessage(syncErr)}`, 'error');
        }
      } else {
        showToast(`${s.fullName} set to ${nextStatus}`, 'success');
      }
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const handleCreateLoginForExisting = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginTarget) return;
    if (loginPw.length < 6) return showToast('Password must be at least 6 characters.', 'error');
    setCreatingLogin(true);
    try {
      const authUserId = await linkAuthAccount(loginTarget, loginPw);
      showToast(`Login account #${authUserId} created & linked to ${loginTarget.rollNumber}!`, 'success');
      setLoginTarget(null);
      setLoginPw('');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setCreatingLogin(false);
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
    <DashboardLayout title="Student Management" subtitle="Create, filter, link login accounts, activate/deactivate, and manage student records">
      <div className="card p-4 mb-5 space-y-3">
        <div className="flex flex-wrap items-center gap-3 justify-between">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              className="input-field pl-9"
              placeholder="Search name, roll no, or email..."
              value={q}
              onChange={(e) => setQ(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { setPage(0); load({ page: 0 }); } }}
            />
          </div>
          <div className="flex gap-2">
            <button onClick={() => { setPage(0); load({ page: 0 }); }} className="btn-secondary"><Search className="w-4 h-4" /> Search</button>
            <button onClick={resetFilters} className="btn-secondary"><RotateCcw className="w-4 h-4" /> Reset</button>
            <button onClick={openCreate} className="btn-primary"><Plus className="w-4 h-4" /> Add Student</button>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-1">
          <select className="input-field" value={deptFilter} onChange={(e) => { setDeptFilter(e.target.value); setPage(0); }}>
            <option value="">All Departments</option>
            {depts.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
          </select>
          <select className="input-field" value={yearFilter} onChange={(e) => { setYearFilter(e.target.value); setPage(0); }}>
            <option value="">All Batch Years</option>
            {[2023, 2024, 2025, 2026, 2027].map((yr) => <option key={yr} value={yr}>{yr}</option>)}
          </select>
          <select className="input-field" value={semFilter} onChange={(e) => { setSemFilter(e.target.value); setPage(0); }}>
            <option value="">All Semesters</option>
            {[1, 2, 3, 4, 5, 6, 7, 8].map((sem) => <option key={sem} value={sem}>Semester {sem}</option>)}
          </select>
          <select className="input-field" value={statusFilter} onChange={(e) => { setStatusFilter(e.target.value); setPage(0); }}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">ACTIVE</option>
            <option value="INACTIVE">INACTIVE</option>
            <option value="GRADUATED">GRADUATED</option>
            <option value="SUSPENDED">SUSPENDED</option>
          </select>
        </div>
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
                  <th className="py-3 px-4">Login Account</th>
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
                    <td className="py-3 px-4">
                      {s.userId ? (
                        <Badge variant="blue">Linked #{s.userId}</Badge>
                      ) : (
                        <button
                          onClick={() => { setLoginTarget(s); setLoginPw(''); setShowLoginPw(false); }}
                          className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 transition"
                        >
                          <KeyRound className="w-3 h-3" /> Create Login
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-4"><Badge variant={s.status === 'ACTIVE' ? 'green' : 'amber'}>{s.status}</Badge></td>
                    <td className="py-3 px-4 text-right whitespace-nowrap space-x-1">
                      <button
                        onClick={() => handleToggleStatus(s)}
                        className={`p-2 rounded-lg transition ${s.status === 'ACTIVE' ? 'hover:bg-amber-50 text-amber-600' : 'hover:bg-emerald-50 text-emerald-600'}`}
                        title={s.status === 'ACTIVE' ? 'Deactivate student & login' : 'Activate student & login'}
                        aria-label={s.status === 'ACTIVE' ? 'Deactivate student' : 'Activate student'}
                      >
                        <Power className="w-4 h-4" />
                      </button>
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

            {!editing && (
              <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                <label className="flex items-center gap-2 text-sm font-semibold text-slate-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={form.createLogin}
                    onChange={(e) => setForm({ ...form, createLogin: e.target.checked })}
                    className="rounded border-slate-300 text-brand-600 focus:ring-brand-500"
                  />
                  Create &amp; link Student login account automatically
                </label>
                {form.createLogin && (
                  <div>
                    <label className="label">Initial Login Password (min 6 chars)</label>
                    <div className="relative">
                      <input
                        type={showPw ? 'text' : 'password'}
                        required={form.createLogin}
                        minLength={6}
                        className="input-field pr-10"
                        placeholder="Set initial student password"
                        value={form.password}
                        onChange={(e) => setForm({ ...form, password: e.target.value })}
                      />
                      <button type="button" onClick={() => setShowPw(!showPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                        {showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={() => setModalOpen(false)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={saving} className="btn-primary">{saving ? 'Saving...' : (editing ? 'Save Changes' : 'Create Student')}</button>
            </div>
          </form>
        </div>
      )}

      {loginTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleCreateLoginForExisting} className="card max-w-md w-full p-6 space-y-4">
            <div className="flex justify-between items-center">
              <h3 className="text-lg font-bold">Create Student Login</h3>
              <button type="button" onClick={() => setLoginTarget(null)}><X className="w-5 h-5 text-slate-400" /></button>
            </div>
            <p className="text-sm text-slate-600">
              Create and link a login account for <strong>{loginTarget.fullName}</strong> ({loginTarget.rollNumber} · {loginTarget.email}).
            </p>
            <div>
              <label className="label">Initial Password</label>
              <div className="relative">
                <input
                  type={showLoginPw ? 'text' : 'password'}
                  required
                  minLength={6}
                  className="input-field pr-10"
                  placeholder="Min. 6 characters"
                  value={loginPw}
                  onChange={(e) => setLoginPw(e.target.value)}
                />
                <button type="button" onClick={() => setShowLoginPw(!showLoginPw)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                  {showLoginPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <button type="button" onClick={() => setLoginTarget(null)} className="btn-secondary">Cancel</button>
              <button type="submit" disabled={creatingLogin} className="btn-primary">
                <KeyRound className="w-4 h-4" /> {creatingLogin ? 'Linking...' : 'Create & Link'}
              </button>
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
