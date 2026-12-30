import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, EmptyState, LoadingState, StatCard } from '../../components/UiPrimitives';
import { CalendarCheck, AlertTriangle, Check } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { AttendanceStats, Course, Enrollment } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminAttendanceOverview: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<{ averageAttendance: number; lowAttendanceStudents: number; threshold: number; courseAverages: Record<string, number>; studentSummaries: AttendanceStats[] } | null>(null);
  const [courses, setCourses] = useState<Course[]>([]);
  const [selectedCourseId, setSelectedCourseId] = useState<number | null>(null);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [courseReport, setCourseReport] = useState<AttendanceStats[]>([]);
  const [statuses, setStatuses] = useState<Record<number, 'PRESENT' | 'ABSENT' | 'LATE'>>({});
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  const loadSummary = async () => {
    setLoading(true);
    try {
      const [sRes, cRes] = await Promise.all([
        api.get('/api/attendance/summary'),
        api.get<Course[]>('/api/courses'),
      ]);
      setSummary(sRes.data);
      setCourses(cRes.data);
      if (!selectedCourseId && cRes.data.length > 0) setSelectedCourseId(cRes.data[0].id);
    } catch (e) {
      showToast(getErrorMessage(e), 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadSummary(); }, []);

  const loadCourseRoster = async (cid: number, d: string) => {
    try {
      const [enRes, repRes, existingRes] = await Promise.all([
        api.get<Enrollment[]>('/api/enrollments', { params: { courseId: cid } }),
        api.get<AttendanceStats[]>(`/api/attendance/course/${cid}/report`),
        api.get<Array<{ studentId: number; status: 'PRESENT' | 'ABSENT' | 'LATE' }>>('/api/attendance', { params: { courseId: cid, date: d } }),
      ]);
      setEnrollments(enRes.data);
      setCourseReport(repRes.data);
      const init: Record<number, 'PRESENT' | 'ABSENT' | 'LATE'> = {};
      enRes.data.forEach((x) => { init[x.studentId] = 'PRESENT'; });
      existingRes.data.forEach((rec) => { init[rec.studentId] = rec.status; });
      setStatuses(init);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  useEffect(() => {
    if (selectedCourseId) loadCourseRoster(selectedCourseId, date);
  }, [selectedCourseId, date]);

  const saveAttendance = async () => {
    const course = courses.find((c) => c.id === selectedCourseId);
    if (!course || enrollments.length === 0) return;
    setSaving(true);
    try {
      await api.post('/api/attendance/mark', {
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        facultyId: course.facultyId ?? 1,
        attendanceDate: date,
        records: enrollments.map((e) => ({
          studentId: e.studentId,
          studentRollNumber: e.studentRollNumber,
          studentName: e.studentName,
          status: statuses[e.studentId] || 'PRESENT',
          remarks: '',
        })),
      });
      showToast(`Attendance saved for ${course.code} on ${date} (duplicates prevented via upsert)`, 'success');
      await loadCourseRoster(course.id, date);
      await loadSummary();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardLayout title="Attendance Management & Overview" subtitle="Mark or edit daily attendance per course and monitor low-attendance alerts">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          {summary && (
            <div className="grid sm:grid-cols-3 gap-4">
              <StatCard label="Average Attendance" value={`${summary.averageAttendance}%`} icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
              <StatCard label="Students Below Threshold" value={summary.lowAttendanceStudents} hint={`Threshold: ${summary.threshold}%`} icon={<AlertTriangle className="w-5 h-5" />} tone="rose" />
              <StatCard label="Tracked Courses" value={Object.keys(summary.courseAverages || {}).length} icon={<CalendarCheck className="w-5 h-5" />} tone="sky" />
            </div>
          )}

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b flex flex-wrap items-end gap-4 justify-between">
              <div>
                <h3 className="font-bold text-slate-900">Mark / Edit Daily Attendance</h3>
                <p className="text-xs text-slate-500">Existing records for the same student, course &amp; date are updated instead of duplicated.</p>
              </div>
              <div className="flex flex-wrap items-end gap-3">
                <div>
                  <label className="label">Course</label>
                  <select className="input-field !w-auto min-w-[230px]" value={selectedCourseId ?? ''} onChange={(e) => setSelectedCourseId(Number(e.target.value))}>
                    {courses.map((c) => <option key={c.id} value={c.id}>{c.code} – {c.title}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Date</label>
                  <input type="date" className="input-field !w-auto" value={date} onChange={(e) => setDate(e.target.value)} />
                </div>
                <button onClick={saveAttendance} disabled={saving || enrollments.length === 0} className="btn-primary">
                  <Check className="w-4 h-4" /> {saving ? 'Saving...' : 'Save Attendance'}
                </button>
              </div>
            </div>
            {enrollments.length === 0 ? (
              <EmptyState title="No enrolled students" subtitle="Enroll students in this course first to mark attendance." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                    <tr><th className="py-3 px-4">Roll No</th><th className="py-3 px-4">Student</th><th className="py-3 px-4">Current %</th><th className="py-3 px-4">Status ({date})</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {enrollments.map((en) => {
                      const st = courseReport.find((r) => r.studentId === en.studentId);
                      return (
                        <tr key={en.id}>
                          <td className="py-3 px-4 font-mono text-xs font-semibold text-brand-700">{en.studentRollNumber}</td>
                          <td className="py-3 px-4 font-semibold">{en.studentName || `Student #${en.studentId}`}</td>
                          <td className="py-3 px-4">{st ? <Badge variant={st.belowThreshold ? 'red' : 'green'}>{st.percentage}%</Badge> : <span className="text-xs text-slate-400">No records</span>}</td>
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
            )}
          </div>

          {summary && (
            <div className="card overflow-hidden">
              <div className="px-5 py-4 border-b font-bold text-slate-900">Student-wise Attendance Summary</div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                    <tr><th className="py-3 px-4">Student</th><th className="py-3 px-4">Present</th><th className="py-3 px-4">Late</th><th className="py-3 px-4">Absent</th><th className="py-3 px-4">Percentage</th><th className="py-3 px-4">Status</th></tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {(summary.studentSummaries || []).map((s) => (
                      <tr key={s.studentId}>
                        <td className="py-3 px-4 font-semibold">{s.studentName}<div className="text-xs font-mono text-slate-500">{s.studentRollNumber}</div></td>
                        <td className="py-3 px-4">{s.presentCount}</td>
                        <td className="py-3 px-4">{s.lateCount}</td>
                        <td className="py-3 px-4">{s.absentCount}</td>
                        <td className="py-3 px-4 font-bold">{s.percentage}%</td>
                        <td className="py-3 px-4"><Badge variant={s.belowThreshold ? 'red' : 'green'}>{s.belowThreshold ? 'LOW ALERT' : 'HEALTHY'}</Badge></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
