import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState, StatCard } from '../../components/UiPrimitives';
import { CalendarCheck, AlertTriangle } from 'lucide-react';
import { api, getErrorMessage } from '../../api/client';
import { AttendanceStats } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminAttendanceOverview: React.FC = () => {
  const { showToast } = useToast();
  const [summary, setSummary] = useState<{ averageAttendance: number; lowAttendanceStudents: number; threshold: number; courseAverages: Record<string, number>; studentSummaries: AttendanceStats[] } | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/attendance/summary').then(({ data }) => setSummary(data))
      .catch((e) => showToast(getErrorMessage(e), 'error')).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="Attendance Overview" subtitle="Institution-wide attendance percentages and low-attendance alerts">
      {loading ? <LoadingState /> : summary && (
        <>
          <div className="grid sm:grid-cols-3 gap-4 mb-6">
            <StatCard label="Average Attendance" value={`${summary.averageAttendance}%`} icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
            <StatCard label="Students Below Threshold" value={summary.lowAttendanceStudents} hint={`Threshold: ${summary.threshold}%`} icon={<AlertTriangle className="w-5 h-5" />} tone="rose" />
            <StatCard label="Tracked Courses" value={Object.keys(summary.courseAverages || {}).length} icon={<CalendarCheck className="w-5 h-5" />} tone="sky" />
          </div>
          <div className="card overflow-hidden">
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
        </>
      )}
    </DashboardLayout>
  );
};
