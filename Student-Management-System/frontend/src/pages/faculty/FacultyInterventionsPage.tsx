import React, { useEffect, useState } from 'react';
import { ShieldAlert, Plus } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState, RiskBadge } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { AcademicIntervention, RiskAssessment } from '../../types';
import { useToast } from '../../context/ToastContext';

export const FacultyInterventionsPage: React.FC = () => {
  const { showToast } = useToast();
  const [risks, setRisks] = useState<RiskAssessment[]>([]);
  const [interventions, setInterventions] = useState<AcademicIntervention[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<RiskAssessment | null>(null);
  const [actionPlan, setActionPlan] = useState('');
  const [followUp, setFollowUp] = useState('');

  const load = async () => {
    setLoading(true);
    try {
      const [r, iv] = await Promise.all([
        api.get<RiskAssessment[]>('/api/analytics/risk'),
        api.get<AcademicIntervention[]>('/api/interventions'),
      ]);
      setRisks(r.data); setInterventions(iv.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const createIntervention = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    try {
      await api.post('/api/interventions', {
        studentId: selected.studentId,
        studentRollNumber: selected.studentRollNumber,
        studentName: selected.studentName,
        riskLevel: selected.riskLevel,
        reasonSummary: selected.reasons.join('; '),
        actionPlan,
        followUpNotes: followUp,
        baselineAttendance: selected.averageAttendance,
        baselinePercentage: selected.averagePercentage,
        currentAttendance: selected.averageAttendance,
        currentPercentage: selected.averagePercentage,
        status: 'OPEN',
      });
      showToast('Intervention created & Kafka alert sent!', 'success');
      setSelected(null); setActionPlan(''); setFollowUp('');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const updateStatus = async (id: number, status: string) => {
    try {
      await api.patch(`/api/interventions/${id}`, { status });
      showToast('Intervention status updated', 'success'); load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Risk Prediction & Faculty Interventions" subtitle="Transparent rule-based student risk engine with mentoring & follow-up tracking">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="card p-5">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-bold text-slate-900 flex items-center gap-2"><ShieldAlert className="w-5 h-5 text-rose-600" /> Academic Risk Analysis (RULE_BASED_V1)</h3>
              <span className="text-xs text-slate-500">Click "Intervene" to create a counselling plan</span>
            </div>
            <div className="grid md:grid-cols-2 gap-4">
              {risks.map((r) => (
                <div key={r.studentId} className="p-4 rounded-xl border border-slate-200 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <p className="font-bold text-slate-900">{r.studentName}</p>
                        <p className="text-xs font-mono text-slate-500">{r.studentRollNumber} · Score {r.riskScore}/100</p>
                      </div>
                      <RiskBadge level={r.riskLevel} />
                    </div>
                    <p className="text-xs text-slate-600 mt-2">Att: <strong>{r.averageAttendance}%</strong> · Marks: <strong>{r.averagePercentage}%</strong> · Failed: <strong>{r.failedCourses}</strong></p>
                    <ul className="mt-2 space-y-1 text-xs text-slate-600 list-disc list-inside">
                      {r.reasons.map((rs, i) => <li key={i}>{rs}</li>)}
                    </ul>
                  </div>
                  <div className="flex justify-end">
                    <button onClick={() => { setSelected(r); setActionPlan(r.recommendedAction); }} className="btn-secondary !py-1.5 !px-3 !text-xs">
                      <Plus className="w-3.5 h-3.5" /> Create Intervention
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {selected && (
            <form onSubmit={createIntervention} className="card p-6 border-brand-200 bg-brand-50/30 space-y-4">
              <h3 className="font-bold text-slate-900">New Intervention for {selected.studentName} ({selected.riskLevel} RISK)</h3>
              <div><label className="label">Action Plan</label><textarea required rows={3} className="input-field" value={actionPlan} onChange={(e) => setActionPlan(e.target.value)} /></div>
              <div><label className="label">Initial Follow-up Notes</label><input className="input-field" value={followUp} onChange={(e) => setFollowUp(e.target.value)} placeholder="Counselling schedule or mentor notes" /></div>
              <div className="flex gap-2">
                <button type="submit" className="btn-primary">Save Intervention</button>
                <button type="button" onClick={() => setSelected(null)} className="btn-secondary">Cancel</button>
              </div>
            </form>
          )}

          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-4">Intervention Records</h3>
            <div className="space-y-3">
              {interventions.map((iv) => (
                <div key={iv.id} className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-start justify-between gap-4">
                  <div className="flex-1 min-w-[240px]">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-bold text-sm text-slate-900">{iv.studentName} ({iv.studentRollNumber})</p>
                      <RiskBadge level={iv.riskLevel} />
                      <Badge variant={iv.status === 'RESOLVED' ? 'green' : 'blue'}>{iv.status}</Badge>
                    </div>
                    <p className="text-xs text-slate-500 mt-1"><strong>Reason:</strong> {iv.reasonSummary}</p>
                    <p className="text-xs text-slate-700 mt-1"><strong>Plan:</strong> {iv.actionPlan}</p>
                    {iv.followUpNotes && <p className="text-xs text-slate-600 mt-1"><strong>Notes:</strong> {iv.followUpNotes}</p>}
                    <p className="text-[11px] text-slate-400 mt-1.5">Baseline Att: {iv.baselineAttendance}% → Current: {iv.currentAttendance}% · Marks: {iv.baselinePercentage}% → {iv.currentPercentage}%</p>
                  </div>
                  <select className="input-field !w-auto !py-1.5 text-xs" value={iv.status} onChange={(e) => updateStatus(iv.id, e.target.value)}>
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="FOLLOW_UP">FOLLOW_UP</option>
                    <option value="RESOLVED">RESOLVED</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
