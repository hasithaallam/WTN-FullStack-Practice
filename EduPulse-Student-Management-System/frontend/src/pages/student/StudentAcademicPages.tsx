import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState, RiskBadge, StatCard } from '../../components/UiPrimitives';
import { CalendarCheck, Award } from 'lucide-react';
import { api } from '../../api/client';
import { AcademicIntervention, AttendanceRecord, AttendanceStats, MarksEntry, RiskAssessment, SemesterResult } from '../../types';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, CartesianGrid, Legend } from 'recharts';

export const StudentAttendancePage: React.FC = () => {
  const [overall, setOverall] = useState<AttendanceStats | null>(null);
  const [byCourse, setByCourse] = useState<AttendanceStats[]>([]);
  const [records, setRecords] = useState<AttendanceRecord[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/api/attendance/me').then(({ data }) => {
      setOverall(data.overall); setByCourse(data.byCourse || []); setRecords(data.records || []);
    }).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Attendance" subtitle="Course-wise percentages and complete daily attendance history">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="grid sm:grid-cols-4 gap-4">
            <StatCard label="Overall %" value={`${overall?.percentage ?? 0}%`} icon={<CalendarCheck className="w-5 h-5" />} tone={overall?.belowThreshold ? 'rose' : 'emerald'} />
            <StatCard label="Present" value={overall?.presentCount ?? 0} icon={<CalendarCheck className="w-5 h-5" />} tone="emerald" />
            <StatCard label="Late" value={overall?.lateCount ?? 0} icon={<CalendarCheck className="w-5 h-5" />} tone="amber" />
            <StatCard label="Absent" value={overall?.absentCount ?? 0} icon={<CalendarCheck className="w-5 h-5" />} tone="rose" />
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {byCourse.map((c) => (
              <div key={c.courseId} className="card p-5">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-mono text-xs font-bold text-brand-700">{c.courseCode}</span>
                  <Badge variant={c.belowThreshold ? 'red' : 'green'}>{c.percentage}%</Badge>
                </div>
                <p className="font-bold text-slate-900">{c.courseTitle}</p>
                <p className="text-xs text-slate-500 mt-1">P: {c.presentCount} · L: {c.lateCount} · A: {c.absentCount} / {c.totalClasses}</p>
              </div>
            ))}
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b font-bold">Daily Attendance Log</div>
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                <tr><th className="py-3 px-4">Date</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Status</th></tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {records.map((r) => (
                  <tr key={r.id}>
                    <td className="py-3 px-4 font-mono text-xs">{r.attendanceDate}</td>
                    <td className="py-3 px-4">{r.courseCode} – {r.courseTitle}</td>
                    <td className="py-3 px-4"><Badge variant={r.status === 'PRESENT' ? 'green' : r.status === 'LATE' ? 'amber' : 'red'}>{r.status}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export const StudentResultsPage: React.FC = () => {
  const [marks, setMarks] = useState<MarksEntry[]>([]);
  const [results, setResults] = useState<SemesterResult[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([api.get<MarksEntry[]>('/api/marks/me'), api.get<SemesterResult[]>('/api/results/me')])
      .then(([m, r]) => { setMarks(m.data); setResults(r.data); }).finally(() => setLoading(false));
  }, []);

  return (
    <DashboardLayout title="My Marks & Examination Results" subtitle="Published internal marks, external marks, grades, and SGPA">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          {results.map((r) => (
            <div key={r.id} className="grid sm:grid-cols-4 gap-4">
              <StatCard label="Semester" value={r.semesterName || `Sem ${r.semesterId}`} icon={<Award className="w-5 h-5" />} tone="brand" />
              <StatCard label="SGPA" value={r.sgpa} icon={<Award className="w-5 h-5" />} tone="sky" />
              <StatCard label="Overall %" value={`${r.overallPercentage}%`} icon={<Award className="w-5 h-5" />} tone="emerald" />
              <StatCard label="Result Status" value={r.resultStatus} hint={`${r.passedCourses}/${r.totalCourses} passed`} icon={<Award className="w-5 h-5" />} tone={r.resultStatus === 'PASS' ? 'emerald' : 'rose'} />
            </div>
          ))}

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b font-bold">Course Scorecard</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Course</th><th className="py-3 px-4">Internal</th><th className="py-3 px-4">External</th><th className="py-3 px-4">Total</th><th className="py-3 px-4">Grade</th><th className="py-3 px-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marks.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-semibold">{m.courseCode} – {m.courseTitle}</td>
                      <td className="py-3 px-4">{m.internalMarks} / {m.internalMax}</td>
                      <td className="py-3 px-4">{m.externalMarks} / {m.externalMax}</td>
                      <td className="py-3 px-4 font-bold">{m.totalMarks} / {m.maxTotalMarks} ({m.percentage}%)</td>
                      <td className="py-3 px-4 font-bold text-brand-700">{m.grade} ({m.gradePoint})</td>
                      <td className="py-3 px-4"><Badge variant={m.passStatus === 'PASS' ? 'green' : 'red'}>{m.passStatus}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};

export const StudentPerformancePage: React.FC = () => {
  const [marks, setMarks] = useState<MarksEntry[]>([]);
  const [risk, setRisk] = useState<RiskAssessment | null>(null);
  const [interventions, setInterventions] = useState<AcademicIntervention[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      api.get<MarksEntry[]>('/api/marks/me'),
      api.get<RiskAssessment>('/api/analytics/risk/me'),
      api.get<AcademicIntervention[]>('/api/interventions/me'),
    ]).then(([m, r, iv]) => { setMarks(m.data); setRisk(r.data); setInterventions(iv.data); }).finally(() => setLoading(false));
  }, []);

  const chartData = marks.map((m) => ({
    course: m.courseCode,
    internalPct: Math.round((m.internalMarks / m.internalMax) * 100),
    externalPct: Math.round((m.externalMarks / m.externalMax) * 100),
  }));

  return (
    <DashboardLayout title="Academic Performance & Risk Insights" subtitle="Internal vs external comparison and transparent rule-based guidance">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-4">Internal vs External Score Comparison (%)</h3>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                  <XAxis dataKey="course" />
                  <YAxis domain={[0, 100]} />
                  <Tooltip />
                  <Legend />
                  <Bar dataKey="internalPct" name="Internal %" fill="#6366f1" radius={[6, 6, 0, 0]} />
                  <Bar dataKey="externalPct" name="External %" fill="#0ea5e9" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {risk && (
            <div className="card p-6">
              <div className="flex justify-between items-center mb-3">
                <div>
                  <h3 className="font-bold text-slate-900">Academic Risk Classification</h3>
                  <p className="text-xs text-slate-500">Model: {risk.modelType} (transparent rule-based engine, not trained ML)</p>
                </div>
                <RiskBadge level={risk.riskLevel} />
              </div>
              <p className="text-sm text-slate-700 mb-2">Risk Score: <strong>{risk.riskScore}/100</strong> · Attendance: <strong>{risk.averageAttendance}%</strong> · Average Marks: <strong>{risk.averagePercentage}%</strong></p>
              <ul className="list-disc list-inside text-sm text-slate-600 space-y-1">
                {risk.reasons.map((r, i) => <li key={i}>{r}</li>)}
              </ul>
              <p className="mt-3 text-sm font-semibold text-brand-700">Recommendation: {risk.recommendedAction}</p>
            </div>
          )}

          {interventions.length > 0 && (
            <div className="card p-5">
              <h3 className="font-bold text-slate-900 mb-3">Faculty Support & Mentoring Plans</h3>
              <div className="space-y-3">
                {interventions.map((iv) => (
                  <div key={iv.id} className="p-4 rounded-xl bg-slate-50 border">
                    <div className="flex justify-between items-center mb-1">
                      <p className="font-bold text-sm">Advisor: {iv.facultyName}</p>
                      <Badge variant="blue">{iv.status}</Badge>
                    </div>
                    <p className="text-sm text-slate-700">{iv.actionPlan}</p>
                    {iv.followUpNotes && <p className="text-xs text-slate-500 mt-1">Follow-up: {iv.followUpNotes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </DashboardLayout>
  );
};
