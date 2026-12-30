import React, { useEffect, useState } from 'react';
import { Send } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Examination, SemesterResult } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminResultsPage: React.FC = () => {
  const { showToast } = useToast();
  const [exams, setExams] = useState<Examination[]>([]);
  const [results, setResults] = useState<SemesterResult[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [e, r] = await Promise.all([api.get<Examination[]>('/api/exams'), api.get<SemesterResult[]>('/api/results')]);
      setExams(e.data); setResults(r.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const publish = async (examId: number) => {
    try {
      await api.post(`/api/exams/${examId}/publish`);
      showToast('Results published & Kafka notifications sent!', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Examinations & Results" subtitle="Publish examination results and monitor semester SGPA summaries">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b font-bold text-slate-900">Examinations</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Examination</th><th className="py-3 px-4">Course</th><th className="py-3 px-4">Max Marks</th><th className="py-3 px-4">Status</th><th className="py-3 px-4 text-right">Action</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {exams.map((ex) => (
                    <tr key={ex.id}>
                      <td className="py-3 px-4 font-semibold">{ex.name}<div className="text-xs text-slate-500">{ex.semesterName}</div></td>
                      <td className="py-3 px-4 font-mono text-xs">{ex.courseCode} – {ex.courseTitle}</td>
                      <td className="py-3 px-4">{ex.internalMaxMarks} + {ex.externalMaxMarks}</td>
                      <td className="py-3 px-4"><Badge variant={ex.published ? 'green' : 'amber'}>{ex.published ? 'PUBLISHED' : 'DRAFT'}</Badge></td>
                      <td className="py-3 px-4 text-right">
                        <button onClick={() => publish(ex.id)} className="btn-primary !py-1.5 !px-3 !text-xs"><Send className="w-3.5 h-3.5" /> {ex.published ? 'Republish' : 'Publish'}</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="card overflow-hidden">
            <div className="px-5 py-4 border-b font-bold text-slate-900">Student Semester Results</div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Student</th><th className="py-3 px-4">Semester</th><th className="py-3 px-4">Passed/Total</th><th className="py-3 px-4">Overall %</th><th className="py-3 px-4">SGPA</th><th className="py-3 px-4">Result</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {results.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-semibold">{r.studentName}<div className="text-xs font-mono text-slate-500">{r.studentRollNumber}</div></td>
                      <td className="py-3 px-4 text-slate-600">{r.semesterName}</td>
                      <td className="py-3 px-4">{r.passedCourses} / {r.totalCourses}</td>
                      <td className="py-3 px-4 font-bold">{r.overallPercentage}%</td>
                      <td className="py-3 px-4 font-bold text-brand-700">{r.sgpa}</td>
                      <td className="py-3 px-4"><Badge variant={r.resultStatus === 'PASS' ? 'green' : 'red'}>{r.resultStatus}</Badge></td>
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
