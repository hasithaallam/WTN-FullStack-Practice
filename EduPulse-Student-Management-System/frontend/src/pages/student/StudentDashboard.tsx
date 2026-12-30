import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, Award, ShieldCheck, ArrowRight, AlertTriangle } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { AttendanceStats, Enrollment, MarksEntry, RiskAssessment, SemesterResult } from '../../types';

export const StudentDashboard: React.FC = () => {
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [attOverall, setAttOverall] = useState<AttendanceStats | null>(null);
  const [attByCourse, setAttByCourse] = useState<AttendanceStats[]>([]);
  const [marks, setMarks] = useState<MarksEntry[]>([]);
  const [results, setResults] = useState<SemesterResult[]>([]);
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [en, att, mk, rs, rk] = await Promise.allSettled([
          api.get<Enrollment[]>('/api/enrollments'),
          api.get('/api/attendance/me'),
          api.get<MarksEntry[]>('/api/marks/me'),
          api.get<SemesterResult[]>('/api/results/me'),
          api.get<RiskAssessment>('/api/analytics/risk/me'),
        ]);
        if (en.status === 'fulfilled') setEnrollments(en.value.data);
        if (att.status === 'fulfilled') { setAttOverall(att.value.data.overall); setAttByCourse(att.value.data.byCourse || []); }
        if (mk.status === 'fulfilled') setMarks(mk.value.data);
        if (rs.status === 'fulfilled') setResults(rs.value.data);
        if (rk.status === 'fulfilled') setRisk(rk.value.data);
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <DashboardLayout title="Student Dashboard"><LoadingState /></DashboardLayout>;

  const latestResult = results[0];

  return (
    <DashboardLayout title="Student Dashboard" subtitle="Track your courses, attendance, published results, and academic success insights">
      {attOverall?.belowThreshold && (
        <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <p className="text-sm font-medium">Your overall attendance is <strong>{attOverall.percentage}%</strong> (below the 75% requirement). Please review your course attendance.</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Enrolled Courses" value={enrollments.length} icon={<BookOpen className="w-5 h-5" />} tone="brand" />
        <StatCard label="Overall Attendance" value={`${attOverall?.percentage ?? 0}%`} hint={`${attOverall?.presentCount ?? 0} present / ${attOverall?.totalClasses ?? 0} classes`} icon={<CalendarCheck className="w-5 h-5" />} tone={attOverall?.belowThreshold ? 'rose' : 'emerald'} />
        <StatCard label="Latest SGPA" value={latestResult ? latestResult.sgpa : '—'} hint={latestResult ? `${latestResult.overallPercentage}% overall` : 'No published results yet'} icon={<Award className="w-5 h-5" />} tone="sky" />
        <StatCard label="Academic Risk" value={risk?.riskLevel ?? 'LOW'} hint={`Rule-based score: ${risk?.riskScore ?? 0}/100`} icon={<ShieldCheck className="w-5 h-5" />} tone={risk?.riskLevel === 'HIGH' ? 'rose' : risk?.riskLevel === 'MEDIUM' ? 'amber' : 'emerald'} />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">Attendance by Course (%)</h3>
            <Link to="/student/attendance" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">Details <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={attByCourse}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="courseCode" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="percentage" name="Attendance %" fill="#10b981" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">Course Marks Breakdown (%)</h3>
            <Link to="/student/results" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">Full scorecard <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="h-60">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={marks}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="courseCode" tick={{ fontSize: 12 }} />
                <YAxis domain={[0, 100]} />
                <Tooltip />
                <Bar dataKey="percentage" name="Total %" fill="#6366f1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {risk && (
        <div className="card p-5 mt-6">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <h3 className="font-bold text-slate-900">Academic Risk Explanation (Rule-Based)</h3>
            <RiskBadge level={risk.riskLevel} />
          </div>
          <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
            {risk.reasons.map((r, i) => <li key={i}>{r}</li>)}
          </ul>
          <p className="text-sm text-brand-700 font-medium mt-3">Recommended Next Step: {risk.recommendedAction}</p>
        </div>
      )}
    </DashboardLayout>
  );
};
