import React, { useEffect, useState } from 'react';
import { Send, Save } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Examination, MarksEntry, Student } from '../../types';
import { useToast } from '../../context/ToastContext';

export const FacultyMarksPage: React.FC = () => {
  const { showToast } = useToast();
  const [exams, setExams] = useState<Examination[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedExamId, setSelectedExamId] = useState<number | null>(null);
  const [marks, setMarks] = useState<MarksEntry[]>([]);
  const [form, setForm] = useState({ studentId: '', internalMarks: 30, externalMarks: 45, remarks: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [e, s] = await Promise.all([api.get<Examination[]>('/api/exams'), api.get<Student[]>('/api/students/all')]);
      setExams(e.data); setStudents(s.data);
      const eid = selectedExamId ?? e.data[0]?.id ?? null;
      setSelectedExamId(eid);
      if (eid) {
        const m = await api.get<MarksEntry[]>('/api/marks', { params: { examId: eid } });
        setMarks(m.data);
      }
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  useEffect(() => {
    if (selectedExamId) {
      api.get<MarksEntry[]>('/api/marks', { params: { examId: selectedExamId } }).then(({ data }) => setMarks(data));
    }
  }, [selectedExamId]);

  const currentExam = exams.find((x) => x.id === selectedExamId);

  const saveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((x) => String(x.id) === form.studentId);
    if (!stu || !currentExam) return;
    try {
      await api.post('/api/marks', {
        examinationId: currentExam.id,
        studentId: stu.id,
        studentRollNumber: stu.rollNumber,
        studentName: stu.fullName,
        departmentId: stu.departmentId,
        departmentName: stu.departmentName,
        internalMarks: Number(form.internalMarks),
        externalMarks: Number(form.externalMarks),
        remarks: form.remarks,
      });
      showToast('Marks saved & grade recalculated!', 'success');
      const m = await api.get<MarksEntry[]>('/api/marks', { params: { examId: currentExam.id } });
      setMarks(m.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const publish = async () => {
    if (!currentExam) return;
    try {
      await api.post(`/api/exams/${currentExam.id}/publish`);
      showToast('Exam results published & Kafka alerts dispatched!', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Marks Entry & Result Publication" subtitle="Enter internal & external marks with automatic validation and grade calculation">
      {loading ? <LoadingState /> : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="card p-4 flex flex-wrap items-center justify-between gap-3">
              <select className="input-field !w-auto flex-1" value={selectedExamId ?? ''} onChange={(e) => setSelectedExamId(Number(e.target.value))}>
                {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.courseCode} – {ex.name}</option>)}
              </select>
              {currentExam && (
                <button onClick={publish} className="btn-primary">
                  <Send className="w-4 h-4" /> {currentExam.published ? 'Republish Results' : 'Publish Results'}
                </button>
              )}
            </div>

            <div className="card overflow-hidden">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
                  <tr><th className="py-3 px-4">Student</th><th className="py-3 px-4">Internal</th><th className="py-3 px-4">External</th><th className="py-3 px-4">Total</th><th className="py-3 px-4">Grade</th><th className="py-3 px-4">Status</th></tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {marks.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-semibold">{m.studentName}<div className="text-xs font-mono text-slate-500">{m.studentRollNumber}</div></td>
                      <td className="py-3 px-4">{m.internalMarks} / {m.internalMax}</td>
                      <td className="py-3 px-4">{m.externalMarks} / {m.externalMax}</td>
                      <td className="py-3 px-4 font-bold">{m.totalMarks} ({m.percentage}%)</td>
                      <td className="py-3 px-4 font-bold text-brand-700">{m.grade}</td>
                      <td className="py-3 px-4"><Badge variant={m.passStatus === 'PASS' ? 'green' : 'red'}>{m.passStatus}</Badge></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <form onSubmit={saveMarks} className="card p-5 space-y-3 h-fit">
            <h3 className="font-bold text-slate-900">Enter / Update Marks</h3>
            {currentExam && <p className="text-xs text-slate-500">Limits: Internal max {currentExam.internalMaxMarks}, External max {currentExam.externalMaxMarks}</p>}
            <div>
              <label className="label">Student</label>
              <select required className="input-field" value={form.studentId} onChange={(e) => setForm({ ...form, studentId: e.target.value })}>
                <option value="">Select Student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber} – {s.fullName}</option>)}
              </select>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div><label className="label">Internal</label><input type="number" step="0.5" min={0} max={currentExam?.internalMaxMarks ?? 40} className="input-field" value={form.internalMarks} onChange={(e) => setForm({ ...form, internalMarks: Number(e.target.value) })} /></div>
              <div><label className="label">External</label><input type="number" step="0.5" min={0} max={currentExam?.externalMaxMarks ?? 60} className="input-field" value={form.externalMarks} onChange={(e) => setForm({ ...form, externalMarks: Number(e.target.value) })} /></div>
            </div>
            <div><label className="label">Remarks</label><input className="input-field" value={form.remarks} onChange={(e) => setForm({ ...form, remarks: e.target.value })} placeholder="Optional note" /></div>
            <button type="submit" className="btn-primary w-full"><Save className="w-4 h-4" /> Save Marks</button>
          </form>
        </div>
      )}
    </DashboardLayout>
  );
};
