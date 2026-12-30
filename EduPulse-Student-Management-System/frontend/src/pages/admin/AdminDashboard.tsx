import React, { useEffect, useState } from 'react';
import { GraduationCap, Users, Building2, BookOpen, CalendarCheck, Award, ShieldAlert, TrendingUp } from 'lucide-react';
import {
  ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid,
  PieChart, Pie, Cell, ScatterChart, Scatter, ZAxis, Legend,
} from 'recharts';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { RiskAssessment } from '../../types';

const COLORS = ['#10b981', '#f59e0b', '#ef4444'];

export const AdminDashboard: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [stuSum, setStuSum] = useState<{ totalStudents: number; activeStudents: number; byDepartment: Record<string, number> }>({ totalStudents: 0, activeStudents: 0, byDepartment: {} });
  const [facCount, setFacCount] = useState(0);
  const [courseSum, setCourseSum] = useState<{ totalDepartments: number; totalCourses: number; totalEnrollments: number; enrollmentsByCourse: Record<string, number> }>({ totalDepartments: 0, totalCourses: 0, totalEnrollments: 0, enrollmentsByCourse: {} });
  const [attSum, setAttSum] = useState<{ averageAttendance: number; lowAttendanceStudents: number; courseAverages: Record<string, number> }>({ averageAttendance: 0, lowAttendanceStudents: 0, courseAverages: {} });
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
        if (s.status === 'fulfilled') setStuSum(s.value.data);
        if (f.status === 'fulfilled') setFacCount(f.value.data.totalFaculty ?? 0);
        if (c.status === 'fulfilled') setCourseSum(c.value.data);
        if (a.status === 'fulfilled') setAttSum(a.value.data);
        if (r.status === 'fulfilled') setAnalytics(r.value.data);
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  if (loading) return <DashboardLayout title="Admin Dashboard"><LoadingState label="Loading institutional analytics..." /></DashboardLayout>;

  const deptChart = Object.entries(stuSum.byDepartment || {}).map(([name, count]) => ({ name, count }));
  const enrollChart = Object.entries(courseSum.enrollmentsByCourse || {}).map(([course, count]) => ({ course: course.slice(0, 18), count }));
  const riskPie = analytics ? [
    { name: 'Low Risk', value: analytics.lowRiskCount },
    { name: 'Medium Risk', value: analytics.mediumRiskCount },
    { name: 'High Risk', value: analytics.highRiskCount },
  ] : [];

  return (
    <DashboardLayout title="Institutional Admin Dashboard" subtitle="Real-time overview of students, faculty, attendance, results & rule-based risk intelligence">
      <div className="grid sm:grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
        <StatCard label="Total Students" value={stuSum.totalStudents} hint={`${stuSum.activeStudents} active`} icon={<GraduationCap className="w-5 h-5" />} tone="brand" />
        <StatCard label="Total Faculty" value={facCount} hint={`${courseSum.totalDepartments} departments`} icon={<Users className="w-5 h-5" />} tone="sky" />
        <StatCard label="Avg Attendance" value={`${attSum.averageAttendance}%`} hint={`${attSum.lowAttendanceStudents} below 75%`} icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
        <StatCard label="Pass Percentage" value={`${analytics?.passPercentage ?? 0}%`} hint={`${analytics?.highRiskCount ?? 0} high-risk students`} icon={<Award className="w-5 h-5" />} tone={analytics && analytics.highRiskCount > 0 ? 'rose' : 'emerald'} />
      </div>

      <div className="grid sm:grid-cols-3 gap-4 mb-6">
        <StatCard label="Courses Offered" value={courseSum.totalCourses} icon={<BookOpen className="w-5 h-5" />} tone="brand" />
        <StatCard label="Active Enrollments" value={courseSum.totalEnrollments} icon={<Building2 className="w-5 h-5" />} tone="sky" />
        <StatCard label="Average Marks" value={`${analytics?.averagePercentage ?? 0}%`} hint="Rule-based risk model active" icon={<TrendingUp className="w-5 h-5" />} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6 mb-6">
        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Internal vs External Performance by Course (%)</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={analytics?.coursePerformance || []}>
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
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-1">Academic Risk Distribution</h3>
          <p className="text-xs text-slate-500 mb-3">Transparent deterministic rule-based scoring (RULE_BASED_V1)</p>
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
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Students by Department</h3>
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
        </div>

        <div className="card p-5">
          <h3 className="font-bold text-slate-900 mb-4">Attendance vs Marks Analysis</h3>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <ScatterChart>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis type="number" dataKey="attendance" name="Attendance" unit="%" domain={[0, 100]} />
                <YAxis type="number" dataKey="marks" name="Marks" unit="%" domain={[0, 100]} />
                <ZAxis range={[90, 180]} />
                <Tooltip cursor={{ strokeDasharray: '3 3' }} />
                <Scatter name="Students" data={analytics?.attendanceVsMarks || []} fill="#6366f1" />
              </ScatterChart>
            </ResponsiveContainer>
          </div>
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
              {(analytics?.riskAssessments || []).map((r) => (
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
