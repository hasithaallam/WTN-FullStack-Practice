import React, { useEffect, useState } from 'react';
import { PlusCircle, AlertTriangle } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, EmptyState, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Course, Enrollment } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const StudentCoursesPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [enrolled, setEnrolled] = useState<Enrollment[]>([]);
  const [catalog, setCatalog] = useState<Course[]>([]);
  const [enrollError, setEnrollError] = useState('');
  const [catalogError, setCatalogError] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    setEnrollError('');
    setCatalogError('');
    try {
      const [e, c] = await Promise.allSettled([
        api.get<Enrollment[]>('/api/enrollments'),
        api.get<Course[]>('/api/courses'),
      ]);
      if (e.status === 'fulfilled') setEnrolled(e.value.data);
      else setEnrollError(getErrorMessage(e.reason, 'Could not load your enrollments.'));
      if (c.status === 'fulfilled') setCatalog(c.value.data);
      else setCatalogError(getErrorMessage(c.reason, 'CourseService (:8084) is currently unavailable.'));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, [user?.profileId]);

  const enroll = async (course: Course) => {
    if (!user?.profileId) {
      return showToast('Your student profile link is pending. Sign out and sign back in after StudentService restarts.', 'error');
    }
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
  const availableCourses = catalog.filter((c) => !enrolledIds.has(c.id));

  return (
    <DashboardLayout title="My Courses" subtitle="View enrolled courses and register for eligible courses">
      {loading ? <LoadingState /> : (
        <div className="space-y-8">
          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">Enrolled Courses ({enrolled.length})</h2>
            {enrollError ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-amber-900 text-sm">
                <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-semibold">Unable to load enrollments</p>
                  <p className="text-amber-800 mt-0.5">
                    {enrollError}
                    {user?.profileId == null && ' Your account profileId is currently null — sign out and back in after restarting auth-service & student-service to auto-link your profile.'}
                  </p>
                </div>
              </div>
            ) : enrolled.length === 0 ? (
              <div className="card">
                <EmptyState title="Not enrolled in any courses yet" subtitle="Browse the available course catalog below to enroll." />
              </div>
            ) : (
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
            )}
          </div>

          <div>
            <h2 className="text-base font-bold text-slate-900 mb-3">Available Course Catalog</h2>
            {catalogError ? (
              <div className="rounded-2xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900">{catalogError}</div>
            ) : availableCourses.length === 0 ? (
              <div className="card"><EmptyState title="No additional courses available" subtitle="You are enrolled in all currently offered courses." /></div>
            ) : (
              <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {availableCourses.map((c) => (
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
            )}
          </div>
        </div>
      )}
    </DashboardLayout>
  );
};
