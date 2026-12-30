import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axios from 'axios';
import { BookOpen, CalendarCheck, Award, ShieldCheck, ArrowRight, AlertTriangle, ServerOff } from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid } from 'recharts';
import { DashboardLayout } from '../../components/DashboardLayout';
import { EmptyState, LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { AttendanceStats, Enrollment, MarksEntry, RiskAssessment, SemesterResult } from '../../types';

const isProfilePending403 = (reason: unknown, profileId: number | null | undefined) =>
  profileId == null && axios.isAxiosError(reason) && reason.response?.status === 403;

export const StudentDashboard: React.FC = () => {
  const { user, refreshUser } = useAuth();
  const { showToast } = useToast();
  const [refreshingLink, setRefreshingLink] = useState(false);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [enrollPendingProfile, setEnrollPendingProfile] = useState(false);
  const [attOverall, setAttOverall] = useState<AttendanceStats | null>(null);
  const [attByCourse, setAttByCourse] = useState<AttendanceStats[]>([]);
  const [marks, setMarks] = useState<MarksEntry[]>([]);
  const [results, setResults] = useState<SemesterResult[]>([]);
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [unavailable, setUnavailable] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      setEnrollPendingProfile(false);
      try {
        const [en, att, mk, rs, rk] = await Promise.allSettled([
          api.get<Enrollment[]>('/api/enrollments'),
          api.get('/api/attendance/me'),
          api.get<MarksEntry[]>('/api/marks/me'),
          api.get<SemesterResult[]>('/api/results/me'),
          api.get<RiskAssessment>('/api/analytics/risk/me'),
        ]);
        const failed: string[] = [];
        if (en.status === 'fulfilled') setEnrollments(en.value.data);
        else if (isProfilePending403(en.reason, user?.profileId)) setEnrollPendingProfile(true);
        else failed.push('CourseService (Enrollments)');
        if (att.status === 'fulfilled') {
          setAttOverall(att.value.data.overall);
          setAttByCourse(att.value.data.byCourse || []);
        } else if (!isProfilePending403(att.reason, user?.profileId)) failed.push('AttendanceService');
        if (mk.status === 'fulfilled') setMarks(mk.value.data);
        else if (!isProfilePending403(mk.reason, user?.profileId)) failed.push('ResultService (Marks)');
        if (rs.status === 'fulfilled') setResults(rs.value.data);
        else if (!isProfilePending403(rs.reason, user?.profileId)) failed.push('ResultService (Results)');
        if (rk.status === 'fulfilled') setRisk(rk.value.data);
        else if (!isProfilePending403(rk.reason, user?.profileId)) failed.push('ResultService (Risk Analytics)');
        setUnavailable(failed);
      } finally {
        setLoading(false);
      }
    })();
  }, [user?.profileId]);

  if (loading) return <DashboardLayout title="Student Dashboard"><LoadingState /></DashboardLayout>;

  const latestResult = results[0];
  const hasAtt = attOverall !== null;
  const hasRisk = risk !== null;

  return (
    <DashboardLayout title="Student Dashboard" subtitle="Track your courses, attendance, published results, and academic success insights">
      {user?.profileId == null && (
        <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex flex-wrap items-center justify-between gap-3 text-amber-900">
          <div className="flex items-center gap-3">
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0" />
            <p className="text-sm font-medium">
              Your student profile link is pending. Sign out and sign back in once <strong>StudentService</strong> is online to complete automatic profile linking.
            </p>
          </div>
          <button
            onClick={async () => {
              setRefreshingLink(true);
              try {
                const updated = await refreshUser();
                if (updated?.profileId) {
                  showToast(`Student profile linked (#${updated.profileId})!`, 'success');
                } else {
                  showToast('Profile is still unlinked. Restart auth-service & student-service with the latest JARs, then try again.', 'info');
                }
              } finally {
                setRefreshingLink(false);
              }
            }}
            disabled={refreshingLink}
            className="btn-secondary !py-1.5 !text-xs shrink-0"
          >
            {refreshingLink ? 'Checking...' : 'Check Profile Link'}
          </button>
        </div>
      )}

      {unavailable.length > 0 && (
        <div className="mb-5 rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-900">
          <ServerOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
          <div className="text-sm">
            <p className="font-semibold">Some academic services are currently unavailable:</p>
            <p className="text-amber-800 mt-0.5">{unavailable.join(', ')}. Cards for unavailable services show <strong>Unavailable</strong> instead of assumed zeros.</p>
          </div>
        </div>
      )}

      {attOverall?.belowThreshold && attOverall.totalClasses > 0 && (
        <div className="mb-5 rounded-2xl bg-rose-50 border border-rose-200 p-4 flex items-center gap-3 text-rose-900">
          <AlertTriangle className="w-5 h-5 text-rose-600 shrink-0" />
          <p className="text-sm font-medium">Your overall attendance is <strong>{attOverall.percentage}%</strong> (below the 75% requirement). Please review your course attendance.</p>
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard
          label="Enrolled Courses"
          value={enrollPendingProfile ? 'Pending' : unavailable.includes('CourseService (Enrollments)') ? 'N/A' : enrollments.length}
          hint={enrollPendingProfile ? 'Link student profile first' : unavailable.includes('CourseService (Enrollments)') ? 'Service unavailable' : undefined}
          icon={<BookOpen className="w-5 h-5" />}
          tone={enrollPendingProfile ? 'amber' : 'brand'}
        />
        <StatCard
          label="Overall Attendance"
          value={hasAtt ? `${attOverall.percentage}%` : 'N/A'}
          hint={hasAtt ? `${attOverall.presentCount} present / ${attOverall.totalClasses} classes` : 'AttendanceService unavailable'}
          icon={<CalendarCheck className="w-5 h-5" />}
          tone={hasAtt && attOverall.belowThreshold && attOverall.totalClasses > 0 ? 'rose' : 'emerald'}
        />
        <StatCard
          label="Latest SGPA"
          value={unavailable.includes('ResultService (Results)') ? 'N/A' : (latestResult ? latestResult.sgpa : '—')}
          hint={unavailable.includes('ResultService (Results)') ? 'ResultService unavailable' : (latestResult ? `${latestResult.overallPercentage}% overall` : 'No published results yet')}
          icon={<Award className="w-5 h-5" />}
          tone="sky"
        />
        <StatCard
          label="Academic Risk"
          value={hasRisk ? risk.riskLevel : 'N/A'}
          hint={hasRisk ? `Rule-based score: ${risk.riskScore}/100` : 'ResultService unavailable'}
          icon={<ShieldCheck className="w-5 h-5" />}
          tone={hasRisk && risk.riskLevel === 'HIGH' ? 'rose' : hasRisk && risk.riskLevel === 'MEDIUM' ? 'amber' : 'emerald'}
        />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">Attendance by Course (%)</h3>
            <Link to="/student/attendance" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">Details <ArrowRight className="w-3 h-3" /></Link>
          </div>
          {!hasAtt ? (
            <EmptyState title="AttendanceService unavailable" subtitle="Start attendance-service (:8085) to view course attendance." />
          ) : attByCourse.length === 0 ? (
            <EmptyState title="No attendance records yet" subtitle="Course attendance bars will appear once faculty records sessions." />
          ) : (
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
          )}
        </div>

        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">Course Marks Breakdown (%)</h3>
            <Link to="/student/results" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">Full scorecard <ArrowRight className="w-3 h-3" /></Link>
          </div>
          {unavailable.includes('ResultService (Marks)') ? (
            <EmptyState title="ResultService unavailable" subtitle="Start result-service (:8086) to view published marks." />
          ) : marks.length === 0 ? (
            <EmptyState title="No published marks yet" subtitle="Marks appear here once faculty publishes examination results." />
          ) : (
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
          )}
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
