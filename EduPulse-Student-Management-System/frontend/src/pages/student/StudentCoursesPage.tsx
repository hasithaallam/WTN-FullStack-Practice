import React, { useEffect, useState } from 'react';
import { PlusCircle } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Enrollment } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentCoursesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [enrolled, setEnrolled] = useState<Enrollment[]>([]);
  const [catalog, setCatalog] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [e, c] = await Promise.all([api.get<Enrollment[]>('/api/enrollments'), api.get<Course[]>('/api/courses')]);
      setEnrolled(e.data); setCatalog(c.data);
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); }, []);

  const enroll = async (course: Course) => {
    if (!user?.profileId) return showToast('Your student profile must be linked before enrolling.', 'error');
    try {
      await api.post('/api/enrollments', {
        studentId: user.profileId,
        studentName: user.fullName,
        courseId: course.id,
        semesterId: course.semester.id,
      });
      showToast(`Enrolled in ${course.code}!`, 'success');
      load();
    } catch (err) { showToast(getErrorMessage(err), 'error'); }
  };

  const enrolledIds = new Set(enrolled.map((e) => e.course.id));

  return (
    <DashboardLayout title="My Courses" subtitle="View enrolled courses and register for eligible courses">
      {loading ? <LoadingState /> : (
        <div className="space-y-8">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">Enrolled Courses ({enrolled.length})</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {enrolled.map((en) => (
                <div key={en.id} className="card p-5 space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-brand-50 text-brand-700">{en.course.code}</span>
                    <Badge variant="green">{en.status}</Badge>
                  </div>
                  <h3 className="font-bold text-slate-900">{en.course.title}</h3>
                  <p className="text-xs text-slate-500">{en.course.facultyName || 'Faculty TBA'} · {en.course.credits} credits</p>
                  <p className="text-xs text-slate-400">{en.semester.name}</p>
                </div>
              ))}
            </div>
          </div>

          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">Available Course Catalog</h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {catalog.filter((c) => !enrolledIds.has(c.id)).map((c) => (
                <div key={c.id} className="card p-5 flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700">{c.code}</span>
                      <Badge variant="blue">{c.credits} Credits</Badge>
                    </div>
                    <h3 className="font-bold text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-500 mt-1">{c.description}</p>
                  </div>
                  <button onClick={() => enroll(c)} className="btn-primary w-full !py-2 !text-xs">
                    <PlusCircle className="w-3.5 h-3.5" /> Enroll Now
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
