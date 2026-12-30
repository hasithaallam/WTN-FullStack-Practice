import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { CheckCheck, Megaphone, Bell, ArrowRight } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, EmptyState, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Announcement, NotificationItem } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const NotificationsPage: React.FC = () => {
  const { user, refreshUnread } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [items, setItems] = useState<NotificationItem[]>([]);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [filterCat, setFilterCat] = useState('ALL');
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [audience, setAudience] = useState('ALL');
  const [students, setStudents] = useState<Array<{ id: number; userId?: number | null; fullName: string; rollNumber: string }>>([]);
  const [directUserId, setDirectUserId] = useState('');
  const [directTitle, setDirectTitle] = useState('');
  const [directMsg, setDirectMsg] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const [n, a] = await Promise.all([
        api.get<NotificationItem[]>('/api/notifications'),
        api.get<Announcement[]>('/api/announcements'),
      ]);
      setItems(n.data);
      setAnnouncements(a.data);
      refreshUnread();
    } catch (err) {
      setError(getErrorMessage(err, 'NotificationService (:8087) is currently unavailable.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    if (user?.role === 'ADMIN' || user?.role === 'FACULTY') {
      api.get('/api/students/all').then(({ data }) => setStudents(data || [])).catch(() => {});
    }
  }, [user?.role]);

  const markRead = async (n: NotificationItem) => {
    try {
      await api.patch(`/api/notifications/${n.id}/read`);
      await load();
      if (n.targetRoute) navigate(n.targetRoute);
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const markAllRead = async () => {
    try {
      await api.post('/api/notifications/mark-all-read');
      showToast('All notifications marked as read', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const postAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/announcements', { title, content, audienceRole: audience, priority: 'NORMAL' });
      setTitle(''); setContent('');
      showToast('Announcement published via Kafka!', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const sendDirect = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/notifications/send', {
        recipientUserId: directUserId ? Number(directUserId) : null,
        recipientRole: directUserId ? 'STUDENT' : 'STUDENT',
        title: directTitle,
        message: directMsg,
        category: 'ACADEMIC_ALERT',
        targetRoute: '/student/notifications',
      });
      setDirectTitle(''); setDirectMsg(''); setDirectUserId('');
      showToast('Notification delivered to student(s)!', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const categories = ['ALL', ...Array.from(new Set(items.map((i) => i.category)))];
  const visible = filterCat === 'ALL' ? items : items.filter((i) => i.category === filterCat);

  return (
    <DashboardLayout title="Notification Centre" subtitle="Kafka-driven academic alerts, announcements, and activity updates">
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <button
                  key={c}
                  onClick={() => setFilterCat(c)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition ${
                    filterCat === c ? 'bg-brand-600 text-white border-brand-600' : 'bg-white text-slate-600 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  {c.replace(/_/g, ' ')}
                </button>
              ))}
            </div>
            <button onClick={markAllRead} className="btn-secondary !py-1.5 !text-xs">
              <CheckCheck className="w-4 h-4" /> Mark All Read
            </button>
          </div>

          <div className="card divide-y divide-slate-100">
            {loading ? <LoadingState /> : error ? (
              <EmptyState title="NotificationService unavailable" subtitle={`${error} Start notification-service (:8087) to load live Kafka notifications and announcements.`} />
            ) : visible.length === 0 ? (
              <EmptyState title="No notifications yet" subtitle="Academic alerts from Kafka events will appear here." />
            ) : visible.map((n) => (
              <div
                key={n.id}
                onClick={() => markRead(n)}
                className={`p-4 flex items-start gap-4 cursor-pointer hover:bg-slate-50 transition ${!n.read ? 'bg-brand-50/40' : ''}`}
              >
                <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${!n.read ? 'bg-brand-600 text-white' : 'bg-slate-100 text-slate-500'}`}>
                  <Bell className="w-4 h-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="text-sm font-bold text-slate-900">{n.title}</p>
                    <Badge variant={n.category.includes('ALERT') ? 'red' : n.category === 'RESULT' ? 'green' : 'blue'}>
                      {n.category}
                    </Badge>
                    {!n.read && <span className="w-2 h-2 rounded-full bg-brand-600" />}
                  </div>
                  <p className="text-sm text-slate-600 mt-1">{n.message}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-slate-400">
                    <span>{new Date(n.createdAt).toLocaleString()}</span>
                    {n.sourceEventTopic && <span className="font-mono">{n.sourceEventTopic}</span>}
                    {n.targetRoute && <span className="text-brand-600 font-semibold inline-flex items-center gap-1">Open <ArrowRight className="w-3 h-3" /></span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          {(user?.role === 'ADMIN' || user?.role === 'FACULTY') && (
            <form onSubmit={postAnnouncement} className="card p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Megaphone className="w-4 h-4 text-brand-600" /> Publish Announcement
              </div>
              <div>
                <label className="label">Title</label>
                <input required className="input-field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Exam schedule update" />
              </div>
              <div>
                <label className="label">Audience</label>
                <select className="input-field" value={audience} onChange={(e) => setAudience(e.target.value)}>
                  <option value="ALL">All Users</option>
                  <option value="STUDENT">Students Only</option>
                  <option value="FACULTY">Faculty Only</option>
                </select>
              </div>
              <div>
                <label className="label">Message</label>
                <textarea required rows={3} className="input-field" value={content} onChange={(e) => setContent(e.target.value)} placeholder="Write announcement..." />
              </div>
              <button type="submit" className="btn-primary w-full">Publish & Broadcast</button>
            </form>
          )}

          {(user?.role === 'ADMIN' || user?.role === 'FACULTY') && (
            <form onSubmit={sendDirect} className="card p-5 space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold">
                <Bell className="w-4 h-4 text-brand-600" /> Send Direct Notification
              </div>
              <div>
                <label className="label">Recipient</label>
                <select className="input-field" value={directUserId} onChange={(e) => setDirectUserId(e.target.value)}>
                  <option value="">All Students</option>
                  {students.filter((s) => s.userId).map((s) => (
                    <option key={s.id} value={String(s.userId)}>{s.rollNumber} – {s.fullName}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Title</label>
                <input required className="input-field" value={directTitle} onChange={(e) => setDirectTitle(e.target.value)} placeholder="Assignment reminder" />
              </div>
              <div>
                <label className="label">Message</label>
                <textarea required rows={2} className="input-field" value={directMsg} onChange={(e) => setDirectMsg(e.target.value)} placeholder="Write message..." />
              </div>
              <button type="submit" className="btn-secondary w-full">Send Notification</button>
            </form>
          )}

          <div className="card p-5">
            <h3 className="font-bold text-slate-900 mb-3">Recent Announcements</h3>
            <div className="space-y-3">
              {announcements.map((a) => (
                <div key={a.id} className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-sm font-bold text-slate-900">{a.title}</p>
                    <Badge variant={a.priority === 'HIGH' ? 'red' : 'blue'}>{a.audienceRole}</Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1">{a.content}</p>
                  <p className="text-[11px] text-slate-400 mt-1.5">By {a.createdByName || 'Admin'} · {new Date(a.createdAt).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
