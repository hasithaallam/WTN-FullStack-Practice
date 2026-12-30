import React, { useEffect, useState } from 'react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api } from '../../api/client';
import { FacultyAssignment, Student } from '../../types';

export const FacultyCoursesPage: React.FC = () => {
  const [assignments, setAssignments] = useState<FacultyAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get<FacultyAssignment[]>('/api/faculty/my-assignments').then(({ data }) => setAssignments(data)).finally(() => setLoading(false));
  }, []);
  return (
    <DashboardLayout title="Assigned Courses" subtitle="Courses assigned to you for the active semester">
      {loading ? <LoadingState /> : (
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {assignments.map((a) => (
            <div key={a.id} className="card p-5">
              <div className="flex justify-between items-center mb-2">
                <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">{a.courseCode}</span>
                <Badge variant="blue">Section {a.section}</Badge>
              </div>
              <h3 className="font-bold text-slate-900">{a.courseTitle}</h3>
              <p className="text-xs text-slate-500 mt-1">Course ID #{a.courseId}</p>
            </div>
          ))}
        </div>
      )}
    </DashboardLayout>
  );
};

export const FacultyStudentsPage: React.FC = () => {
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    api.get<Student[]>('/api/students/all').then(({ data }) => setStudents(data)).finally(() => setLoading(false));
  }, []);
  return (
    <DashboardLayout title="Assigned Students" subtitle="Student directory for mentoring and academic tracking">
      <div className="card overflow-hidden">
        {loading ? <LoadingState /> : (
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500 border-b">
              <tr><th className="py-3 px-4">Roll No</th><th className="py-3 px-4">Name</th><th className="py-3 px-4">Department</th><th className="py-3 px-4">Semester</th><th className="py-3 px-4">Status</th></tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="py-3 px-4 font-mono text-xs font-bold text-brand-700">{s.rollNumber}</td>
                  <td className="py-3 px-4 font-semibold">{s.fullName}<div className="text-xs text-slate-500 font-normal">{s.email}</div></td>
                  <td className="py-3 px-4 text-slate-600">{s.departmentName}</td>
                  <td className="py-3 px-4">Sem {s.currentSemester}</td>
                  <td className="py-3 px-4"><Badge variant="green">{s.status}</Badge></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </DashboardLayout>
  );
};
