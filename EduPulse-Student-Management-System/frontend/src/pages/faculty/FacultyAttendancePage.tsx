import React, { useEffect, useState } from 'react';
import { CalendarCheck, Check } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { AttendanceStats, Enrollment, FacultyAssignment } from '../../types';
import { useToast } from '../../context/ToastContext';

export const FacultyAttendancePage: React.FC = () => {
  const { showToast } = useToast();
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [report, setReport] = useState<AttendanceStats[]>([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState<Record<number, 'PRESENT' | 'ABSENT' | 'LATE'>>({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get<FacultyAssignment[]>('/api/faculty/my-assignments').then(({ data }) => {
      setAssignments(data);
      if (data.length > 0) setSelectedCourseId(data[0].courseId);
    }).catch((e) => showToast(getErrorMessage(e), 'error')).finally(() => setLoading(false));
  }, []);

  const loadCourse = async (cid: number) => {
    try {
      const [en, rep] = await Promise.all([
        api.get<Enrollment[]>('/api/enrollments', { params: { courseId: cid } }),
        api.get<AttendanceStats[]>(`/api/attendance/course/${cid}/report`),
      ]);
      setEnrollments(en.data);
      setReport(rep.data);
      const init: Record<number, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
      en.data.forEach((x) => { init[x.studentId] = 'PRESENT'; });
      setStatuses(init);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  useEffect(() => { if (selectedCourseId) loadCourse(selectedCourseId); }, [selectedCourseId]);

  const submit = async () => {
    const course = assignments.find((a) => a.courseId === selectedCourseId);
    if (!course) return;
    try {
      await api.post('/api/attendance/mark', {
        courseId: course.courseId,
        courseCode: course.courseCode,
        courseTitle: course.courseTitle,
        facultyId: course.facultyId,
        attendanceDate: date,
        records: enrollments.map((e) => ({
          studentId: e.studentId,
          studentRollNumber: e.studentRollNumber,
          studentName: e.studentName,
          status: statuses[e.studentId] || 'PRESENT',
          remarks: '',
        })),
      });
      showToast('Attendance saved! Low attendance triggers Kafka alerts.', 'success');
      loadCourse(course.courseId);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Attendance Management" subtitle="Mark daily attendance (Present / Absent / Late) and track low-attendance alerts">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="card p-5 flex flex-wrap items-end gap-4">
            <div className="flex-1 min-w-[240px]">
              <label className="label">Assigned Course</label>
              <select className="input-field" value={selectedCourseId ?? ''} onChange={(e) => setSelectedCourseId(Number(e.target.value))}>
                {assignments.map((a) => <option key={a.id} value={a.courseId}>{a.courseCode} – {a.courseTitle} (Sec {a.section})</option>)}
              </select>
            </div>
            <div>
              <label className="label">Date</label>
              <input type="date" className="input-field" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <button onClick={submit} className="btn-primary"><Check className="w-4 h-4" /> Save Attendance</button>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b font-bold text-slate-900 flex items-center gap-2"><CalendarCheck className="w-4 h-4 text-brand-600" /> Enrolled Students</div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                <tr><th className="py-3 px-4">Roll No</th><th className="py-3 px-4">Student</th><th className="py-3 px-4">Current %</th><th className="py-3 px-4">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {enrollments.map((en) => {
                  const st = report.find((r) => r.studentId === en.studentId);
                  return (
                    <tr key={en.id}>
                      <td className="py-3 px-4 font-mono text-xs font-semibold text-brand-700">{en.studentRollNumber}</td>
                      <td className="py-3 px-4 font-semibold">{en.studentName}</td>
                      <td className="py-3 px-4">
                        {st ? (
                          <Badge variant={st.belowThreshold ? 'red' : 'green'}>{st.percentage}%</Badge>
                        ) : <span className="text-xs text-slate-400">No records</span>}
                      </td>
                      <td className="py-3 px-4">
                        <div className="inline-flex rounded-xl border border-slate-200 overflow-hidden">
                          {(['PRESENT', 'LATE', 'ABSENT'] as const).map((val) => (
                            <button
                              key={val}
                              type="button"
                              onClick={() => setStatuses({ ...statuses, [en.studentId]: val })}
                              className={`px-3 py-1.5 text-xs font-bold transition ${
                                statuses[en.studentId] === val
                                  ? val === 'PRESENT' ? 'bg-emerald-600 text-white' : val === 'LATE' ? 'bg-amber-500 text-white' : 'bg-rose-600 text-white'
                                  : 'bg-white text-slate-600 hover:bg-slate-50'
                              }`}
                            >
                              {val}
                            </button>
                          ))}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
