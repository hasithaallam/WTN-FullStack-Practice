import React, { useEffect, useState } from 'react';
import { Send, Plus, Save } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Examination, SemesterResult, Student } from '../../types';
import { useToast } from '../../context/ToastContext';

export const AdminResultsPage: React.FC = () => {
  const { showToast } = useToast();
  const [exams, setExams] = useState<Examination[]>([]);
  const [results, setResults] = useState<SemesterResult[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);

  const [examForm, setExamForm] = useState({ name: '', examType: 'FINAL', courseId: '', passPercentage: 40 });
  const [marksForm, setMarksForm] = useState({ examinationId: '', studentId: '', internalMarks: 30, externalMarks: 45, remarks: '' });

  const load = async () => {
    setLoading(true);
    try {
      const [e, r, c, s] = await Promise.all([
        api.get<Examination[]>('/api/exams'),
        api.get<SemesterResult[]>('/api/results'),
        api.get<Course[]>('/api/courses'),
        api.get<Student[]>('/api/students/all'),
      ]);
      setExams(e.data); setResults(r.data); setCourses(c.data); setStudents(s.data);
      if (!marksForm.examinationId && e.data.length > 0) {
        setMarksForm((prev) => ({ ...prev, examinationId: String(e.data[0].id) }));
      }
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const createExam = async (e: React.FormEvent) => {
    e.preventDefault();
    const course = courses.find((c) => String(c.id) === examForm.courseId);
    if (!course) return;
    try {
      await api.post('/api/exams', {
        name: examForm.name,
        examType: examForm.examType,
        courseId: course.id,
        courseCode: course.code,
        courseTitle: course.title,
        semesterId: course.semester.id,
        semesterName: course.semester.name,
        examDate: new Date().toISOString().slice(0, 10),
        internalMaxMarks: course.internalMaxMarks,
        externalMaxMarks: course.externalMaxMarks,
        passPercentage: Number(examForm.passPercentage),
        published: false,
      });
      setExamForm({ name: '', examType: 'FINAL', courseId: '', passPercentage: 40 });
      showToast('Examination created!', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const selectedExam = exams.find((x) => String(x.id) === marksForm.examinationId);

  const saveMarks = async (e: React.FormEvent) => {
    e.preventDefault();
    const stu = students.find((x) => String(x.id) === marksForm.studentId);
    if (!stu || !selectedExam) return;
    try {
      await api.post('/api/marks', {
        examinationId: selectedExam.id,
        studentId: stu.id,
        studentRollNumber: stu.rollNumber,
        studentName: stu.fullName,
        departmentId: stu.departmentId,
        departmentName: stu.departmentName,
        internalMarks: Number(marksForm.internalMarks),
        externalMarks: Number(marksForm.externalMarks),
        remarks: marksForm.remarks,
      });
      showToast('Marks saved & grades/SGPA recalculated!', 'success');
      setMarksForm((prev) => ({ ...prev, remarks: '' }));
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const publish = async (examId: number) => {
    try {
      await api.post(`/api/exams/${examId}/publish`);
      showToast('Results published & Kafka notifications sent!', 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  return (
    <DashboardLayout title="Examinations, Marks & Results" subtitle="Create exams, enter/edit marks with max-limit validation, publish results, and track SGPA">
      {loading ? <LoadingState /> : (
        <div className="space-y-6">
          <div className="grid lg:grid-cols-2 gap-6">
            <form onSubmit={createExam} className="card p-5 space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2"><Plus className="w-4 h-4 text-brand-600" /> Create Examination</h3>
              <input required placeholder="Examination Name (e.g. End Sem – EC501)" className="input-field" value={examForm.name} onChange={(e) => setExamForm({ ...examForm, name: e.target.value })} />
              <div className="grid sm:grid-cols-2 gap-3">
                <select required className="input-field" value={examForm.courseId} onChange={(e) => setExamForm({ ...examForm, courseId: e.target.value })}>
                  <option value="">Select Course</option>
                  {courses.map((c) => <option key={c.id} value={c.id}>{c.code} – {c.title}</option>)}
                </select>
                <select className="input-field" value={examForm.examType} onChange={(e) => setExamForm({ ...examForm, examType: e.target.value })}>
                  <option value="FINAL">FINAL</option><option value="MID">MID</option><option value="INTERNAL">INTERNAL</option>
                </select>
              </div>
              <div className="w-40">
                <label className="label">Pass % Threshold</label>
                <input type="number" min={1} max={100} className="input-field" value={examForm.passPercentage} onChange={(e) => setExamForm({ ...examForm, passPercentage: Number(e.target.value) })} />
              </div>
              <button type="submit" className="btn-primary w-full"><Plus className="w-4 h-4" /> Create Exam</button>
            </form>

            <form onSubmit={saveMarks} className="card p-5 space-y-3">
              <h3 className="font-bold text-slate-900 flex items-center gap-2"><Save className="w-4 h-4 text-brand-600" /> Enter / Edit Student Marks</h3>
              <select required className="input-field" value={marksForm.examinationId} onChange={(e) => setMarksForm({ ...marksForm, examinationId: e.target.value })}>
                <option value="">Select Examination</option>
                {exams.map((ex) => <option key={ex.id} value={ex.id}>{ex.courseCode} – {ex.name}</option>)}
              </select>
              <select required className="input-field" value={marksForm.studentId} onChange={(e) => setMarksForm({ ...marksForm, studentId: e.target.value })}>
                <option value="">Select Student</option>
                {students.map((s) => <option key={s.id} value={s.id}>{s.rollNumber} – {s.fullName}</option>)}
              </select>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">Internal (max {selectedExam?.internalMaxMarks ?? 40})</label>
                  <input type="number" step="0.5" min={0} max={selectedExam?.internalMaxMarks ?? 40} className="input-field" value={marksForm.internalMarks} onChange={(e) => setMarksForm({ ...marksForm, internalMarks: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="label">External (max {selectedExam?.externalMaxMarks ?? 60})</label>
                  <input type="number" step="0.5" min={0} max={selectedExam?.externalMaxMarks ?? 60} className="input-field" value={marksForm.externalMarks} onChange={(e) => setMarksForm({ ...marksForm, externalMarks: Number(e.target.value) })} />
                </div>
              </div>
              <input placeholder="Remarks (optional)" className="input-field" value={marksForm.remarks} onChange={(e) => setMarksForm({ ...marksForm, remarks: e.target.value })} />
              <button type="submit" className="btn-primary w-full"><Save className="w-4 h-4" /> Save Marks &amp; Calculate Grade</button>
            </form>
          </div>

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
