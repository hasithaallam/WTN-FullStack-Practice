import React, { useEffect, useState } from 'react';
import { ClipboardCheck, Trash2 } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Enrollment, Student } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminEnrollmentsPage: React.FC = () => {
  const { showToast } = useToast();
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [studentId, setStudentId] = useState('');
  const [courseId, setCourseId] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [e, s, c] = await Promise.all([
        api.get<Enrollment[]>('/api/enrollments'),
        api.get<Student[]>('/api/students/all'),
        api.get<Course[]>('/api/courses'),
      ]);
      setEnrollments(e.data); setStudents(s.data); setCourses(c.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const enroll = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((x) => String(x.id) === studentId);
    const crs = courses.find((x) => String(x.id) === courseId);
    if (!stu || !crs) return;
    try {
      await api.post('/api/enrollments', {
        studentId: stu.id, studentRollNumber: stu.rollNumber, studentName: stu.fullName,
        courseId: crs.id, semesterId: crs.semester.id,
      });
      showToast('Student enrolled (Kafka notification triggered)', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Enrollment Management" subtitle="Assign students to courses with duplicate & seat-capacity validation">
      <form onSubmit={enroll} className="card p-5 mb-6 flex flex-wrap items-end gap-4">
        <div className="flex-1 min-w-[220px]">
          <label className="label">Student</label>
          <select required className="input-field" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            <option value="">Select Student</option>
            {students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber} – {s.fullName}</option>)}
          </select>
        </div>
        <div className="flex-1 min-w-[220px]">
          <label className="label">Course</label>
          <select required className="input-field" value={courseId} onChange={(e) => setCourseId(e.target.value)}>
            <option value="">Select Course</option>
            {courses.map((c) => <option key={c.id} value={c.id}>{c.code} – {c.title}</option>)}
          </select>
        </div>
        <button type="submit" className="btn-primary"><ClipboardCheck className="w-4 h-4" /> Enroll Student</button>
      </form>

      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                <tr><th className="py-3 px-4">Student</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Semester</th><th className="py-3 px-4">Status</th><th className="py-3 px-4"></th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.map((en) => (
                  <tr key={en.id}>
                    <td className="py-3 px-4"><p className="font-semibold">{en.studentName || `Student #${en.studentId}`}</p><p className="text-xs font-mono text-slate-500">{en.studentRollNumber}</p></td>
                    <td className="py-3 px-4"><span className="font-mono text-xs font-bold text-brand-700 mr-2">{en.course.code}</span>{en.course.title}</td>
                    <td className="py-3 px-4 text-slate-600">{en.semester.name}</td>
                    <td className="py-3 px-4"><Badge variant="green">{en.status}</Badge></td>
                    <td className="py-3 px-4 text-right">
                      <button onClick={async () => { await api.delete(`/api/enrollments/${en.id}`); showToast('Enrollment dropped'); load(); }} className="text-rose-500 hover:text-rose-700 p-1.5"><Trash2 className="w-4 h-4" /></button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};
