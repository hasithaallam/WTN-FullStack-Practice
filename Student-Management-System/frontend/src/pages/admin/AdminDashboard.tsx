import React, { useEffect, useState } from 'react';
import { GraduationCap, Users, Building2, BookOpen, CalendarCheck, Award, ShieldAlert, TrendingUp, ServerOff } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend,
} from 'recharts';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { RiskAssessment } from '../../types';

const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

export const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [stuSum, setStuSum] = useState<{ totalStudents: number; activeStudents: number; byDepartment: Record<string, number> } | null>(null);
  const [facCount, setFacCount] = useState<number | null>(null);
  const [courseSum, setCourseSum] = useState<{ totalDepartments: number; totalCourses: number; totalEnrollments: number; enrollmentsByCourse: Record<string, number> } | null>(null);
  const [attSum, setAttSum] = useState<{ averageAttendance: number; lowAttendanceStudents: number; courseAverages: Record<string, number> } | null>(null);
  const [analytics, setAnalytics] = useState<{
    averagePercentage: number; passPercentage: number;
    highRiskCount: number; mediumRiskCount: number; lowRiskCount: number;
    coursePerformance: Array<{ courseCode: string; avgInternalPct: number; avgExternalPct: number; avgTotalPct: number; passRate: number }>;
    gradeDistribution: Record<string, number>;
    attendanceVsMarks: Array<{ studentName: string; attendance: number; marks: number; riskLevel: string }>;
    riskAssessments: RiskAssessment[];
  } | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [s, f, c, a, r] = await Promise.allSettled([
          api.get('/api/students/summary'),
          api.get('/api/faculty/summary'),
          api.get('/api/courses/summary'),
          api.get('/api/attendance/summary'),
          api.get('/api/analytics/overview'),
        ]);
        const failed: string[] = [];
        if (s.status === 'fulfilled') setStuSum(s.value.data);
        else failed.push('StudentService (:8082)');
        if (f.status === 'fulfilled') setFacCount(f.value.data.totalFaculty ?? 0);
        else failed.push('FacultyService (:8083)');
        if (c.status === 'fulfilled') setCourseSum(c.value.data);
        else failed.push('CourseService (:8084)');
        if (a.status === 'fulfilled') setAttSum(a.value.data);
        else failed.push('AttendanceService (:8085)');
        if (r.status === 'fulfilled') setAnalytics(r.value.data);
        else failed.push('ResultService (:8086)');
        setUnavailable(failed);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <DashboardLayout title="Admin Dashboard"><LoadingState label="Loading institutional analytics..." /></DashboardLayout>;

  const deptChart = Object.entries(stuSum?.byDepartment || {}).map(([name, count]) => ({ name, count }));
  const enrollChart = Object.entries(courseSum?.enrollmentsByCourse || {}).map(([course, count]) => ({ course: course.slice(0, 18), count }));
  const riskPie = analytics ? [
    { name: 'Low Risk', value: analytics.lowRiskCount },
    { name: 'Medium Risk', value: analytics.mediumRiskCount },
    { name: 'High Risk', value: analytics.highRiskCount },
  ] : [];

  return (
    <DashboardLayout title="Institutional Admin Dashboard" subtitle="Real-time overview of students, faculty, attendance, results & rule-based risk intelligence">
      {unavailable.length > 0 && (
        <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-900">
          <ServerOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Some institutional microservices are currently unavailable:</p>
            <p className="text-amber-800 mt-0.5">{unavailable.join(', ')}. Unavailable metrics display <strong>N/A</strong> rather than assumed zeros.</p>
          </div>
        </div>
      )}

      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Total Students"
          value={stuSum ? stuSum.totalStudents : 'N/A'}
          hint={stuSum ? `${stuSum.activeStudents} active` : 'StudentService unavailable'}
          icon={<GraduationCap className="w-5 h-5" />}
          tone="brand"
        />
        <StatCard
          label="Total Faculty"
          value={facCount !== null ? facCount : 'N/A'}
          hint={courseSum ? `${courseSum.totalDepartments} departments` : (facCount === null ? 'FacultyService unavailable' : undefined)}
          icon={<Users className="w-5 h-5" />}
          tone="sky"
        />
        <StatCard
          label="Avg Attendance"
          value={attSum ? `${attSum.averageAttendance}%` : 'N/A'}
          hint={attSum ? `${attSum.lowAttendanceStudents} below 75%` : 'AttendanceService unavailable'}
          icon={<CalendarCheck className="w-5 h-5" />}
          tone="emerald"
        />
        <StatCard
          label="Pass Percentage"
          value={analytics ? `${analytics.passPercentage}%` : 'N/A'}
          hint={analytics ? `${analytics.highRiskCount} high-risk students` : 'ResultService unavailable'}
          icon={<Award className="w-5 h-5" />}
          tone={analytics && analytics.highRiskCount > 0 ? 'rose' : 'emerald'}
        />
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Courses Offered" value={courseSum ? courseSum.totalCourses : 'N/A'} icon={<BookOpen className="w-5 h-5" />} tone="brand" />
        <StatCard label="Active Enrollments" value={courseSum ? courseSum.totalEnrollments : 'N/A'} icon={<Building2 className="w-5 h-5" />} tone="sky" />
        <StatCard label="Average Marks" value={analytics ? `${analytics.averagePercentage}%` : 'N/A'} hint={analytics ? 'Rule-based risk model active' : 'ResultService unavailable'} icon={<TrendingUp className="w-5 h-5" />} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Internal vs External Performance by Course (%)</h3>
          {!analytics ? (
            <EmptyState title="ResultService unavailable" subtitle="Start result-service (:8086) to view course performance." />
          ) : (analytics.coursePerformance || []).length === 0 ? (
            <EmptyState title="No performance data yet" subtitle="Enter and publish marks to populate this chart." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={analytics.coursePerformance}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="courseCode" tick={{ fontSize: 12 }} />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="avgInternalPct" name="Internal %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="avgExternalPct" name="External %" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-1">Academic Risk Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Transparent deterministic rule-based scoring (RULE_BASED_V1)</p>
          {!analytics ? (
            <EmptyState title="ResultService unavailable" subtitle="Start result-service (:8086) to view risk distribution." />
          ) : (
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={riskPie} dataKey="value" nameKey="name" innerRadius={55} outerRadius={90} paddingAngle={4} label>
                    {riskPie.map((_, i) => <Cell key={i} fill={COLORS[i]} />)}
                  </Pie>
                  <Tooltip />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Students by Department</h3>
          {!stuSum ? (
            <EmptyState title="StudentService unavailable" subtitle="Start student-service (:8082) to view department distribution." />
          ) : deptChart.length === 0 ? (
            <EmptyState title="No student records yet" subtitle="Add students to populate department counts." />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={deptChart}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                  <YAxis allowDecimals={false} />
                  <Tooltip />
                  <Bar dataKey="count" fill="#4f46e5" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Attendance vs Marks Analysis</h3>
          {!analytics ? (
            <EmptyState title="ResultService unavailable" subtitle="Start result-service (:8086) to view attendance vs marks analysis." />
          ) : (analytics.attendanceVsMarks || []).length === 0 ? (
            <EmptyState title="No combined data yet" subtitle="Attendance and published marks are required to render this plot." />
          ) : (
            <div className="h-60">
              <ResponsiveContainer width="100%" height="100%">
                <ScatterChart>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis type="number" dataKey="attendance" name="Attendance" unit="%" domain={[0, 100]} />
                  <YAxis type="number" dataKey="marks" name="Marks" unit="%" domain={[0, 100]} />
                  <ZAxis range={[90, 180]} />
                  <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                  <Scatter name="Students" data={analytics.attendanceVsMarks} fill="#6366f1" />
                </ScatterChart>
              </ResponsiveContainer>
            </div>
          )}
        </div>
      </div>

      <div className="card p-5 mb-6">
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <ShieldAlert className="w-5 h-5 text-rose-600" />
            <h3 className="font-bold text-slate-900">Student Academic Risk Assessment (Rule-Based)</h3>
          </div>
          <span className="text-xs text-slate-500">Top flagged students</span>
        </div>
        {!analytics ? (
          <EmptyState title="ResultService unavailable" subtitle="Start result-service (:8086) to evaluate academic risk." />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs uppercase tracking-wider text-slate-500 border-b">
                  <th className="py-2.5 px-3">Student</th>
                  <th className="py-2.5 px-3">Attendance</th>
                  <th className="py-2.5 px-3">Avg Marks</th>
                  <th className="py-2.5 px-3">Failed</th>
                  <th className="py-2.5 px-3">Score</th>
                  <th className="py-2.5 px-3">Level</th>
                  <th className="py-2.5 px-3">Primary Reason</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {(analytics.riskAssessments || []).map((r) => (
                  <tr key={r.studentId} className="hover:bg-slate-50">
                    <td className="py-3 px-3 font-semibold text-slate-900">{r.studentName}<div className="text-xs font-normal text-slate-500">{r.studentRollNumber}</div></td>
                    <td className="py-3 px-3">{r.averageAttendance}%</td>
                    <td className="py-3 px-3">{r.averagePercentage}%</td>
                    <td className="py-3 px-3">{r.failedCourses}</td>
                    <td className="py-3 px-3 font-bold">{r.riskScore}/100</td>
                    <td className="py-3 px-3"><RiskBadge level={r.riskLevel} /></td>
                    <td className="py-3 px-3 text-slate-600 max-w-sm">{r.reasons[0]}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {enrollChart.length > 0 && (
        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Course-wise Enrollment</h3>
          <div className="h-56">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={enrollChart}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="course" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="count" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
