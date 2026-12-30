import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, CalendarCheck, FileSpreadsheet, ShieldAlert, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { AcademicIntervention, FacultyAssignment, RiskAssessment } from '../../types';

export const FacultyDashboard: React.FC = () => {
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [risks, setRisks] = useState<RiskAssessment[]>([]);
  const [interventions, setInterventions] = useState<AcademicIntervention[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    (async () => {
      try {
        const [a, r, iv] = await Promise.allSettled([
          api.get<FacultyAssignment[]>('/api/faculty/my-assignments'),
          api.get<RiskAssessment[]>('/api/analytics/risk'),
          api.get<AcademicIntervention[]>('/api/interventions'),
        ]);
        if (a.status === 'fulfilled') setAssignments(a.value.data);
        if (r.status === 'fulfilled') setRisks(r.value.data);
        if (iv.status === 'fulfilled') setInterventions(iv.value.data);
      } finally { setLoading(false); }
    })();
  }, []);

  if (loading) return <DashboardLayout title="Faculty Dashboard"><LoadingState /></DashboardLayout>;

  const highCount = risks.filter((r) => r.riskLevel === 'HIGH').length;
  const openIv = interventions.filter((i) => i.status !== 'RESOLVED').length;

  return (
    <DashboardLayout title="Faculty Workspace" subtitle="Manage assigned courses, attendance, marks, and proactive student interventions">
      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <StatCard label="Assigned Courses" value={assignments.length} icon={<BookOpen className="w-5 h-5" />} tone="brand" />
        <StatCard label="Tracked Students" value={risks.length} icon={<CalendarCheck className="w-5 h-5" />} tone="sky" />
        <StatCard label="High-Risk Students" value={highCount} icon={<ShieldAlert className="w-5 h-5" />} tone="rose" />
        <StatCard label="Active Interventions" value={openIv} icon={<FileSpreadsheet className="w-5 h-5" />} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">My Assigned Courses</h3>
            <Link to="/faculty/courses" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">View all <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-3">
            {assignments.map((a) => (
              <div key={a.id} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm text-slate-900">{a.courseCode} – {a.courseTitle}</p>
                  <p className="text-xs text-slate-500">Section {a.section}</p>
                </div>
                <div className="flex gap-2">
                  <Link to="/faculty/attendance" className="btn-secondary !py-1 !px-2.5 !text-xs">Attendance</Link>
                  <Link to="/faculty/marks" className="btn-primary !py-1 !px-2.5 !text-xs">Marks</Link>
                </div>
              </div>
            ))}
            {assignments.length === 0 && <p className="text-sm text-slate-500">No courses assigned yet.</p>}
          </div>
        </div>

        <div className="card p-5">
          <div className="flex justify-between items-center mb-4">
            <h3 className="font-bold text-slate-900">At-Risk Student Watchlist</h3>
            <Link to="/faculty/interventions" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1">Interventions <ArrowRight className="w-3 h-3" /></Link>
          </div>
          <div className="space-y-3">
            {risks.slice(0, 5).map((r) => (
              <div key={r.studentId} className="p-3.5 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="font-bold text-sm text-slate-900">{r.studentName} <span className="font-mono text-xs text-slate-400">{r.studentRollNumber}</span></p>
                  <p className="text-xs text-slate-600 truncate">{r.reasons[0]}</p>
                  <p className="text-[11px] text-slate-500 mt-0.5">Att: {r.averageAttendance}% · Marks: {r.averagePercentage}%</p>
                </div>
                <RiskBadge level={r.riskLevel} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
