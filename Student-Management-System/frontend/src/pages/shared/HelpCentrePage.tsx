import React, { useEffect, useState } from 'react';
import { HelpCircle, LifeBuoy, ChevronDown, ChevronUp, ServerOff } from 'lucide-react';
import { DashboardLayout } from '../../components/DashboardLayout';
import { Badge, EmptyState, LoadingState } from '../../components/UiPrimitives';
import { api, getErrorMessage } from '../../api/client';
import { Faq, SupportTicket } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';

export const HelpCentrePage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [faqs, setFaqs] = useState<Faq[]>([]);
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [openFaq, setOpenFaq] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [form, setForm] = useState({ category: 'Attendance', subject: '', description: '', priority: 'MEDIUM' });

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const f = await api.get<Faq[]>('/api/faqs');
      setFaqs(f.data);
      if (user) {
        const t = await api.get<SupportTicket[]>('/api/tickets');
        setTickets(t.data);
      }
    } catch (err) {
      setError(getErrorMessage(err, 'NotificationService (:8087) is currently unavailable.'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [user]);

  const submitTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/api/tickets', form);
      setForm({ category: 'Attendance', subject: '', description: '', priority: 'MEDIUM' });
      showToast('Support ticket submitted', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const updateTicketStatus = async (id: number, status: string) => {
    try {
      await api.patch(`/api/tickets/${id}`, { status, resolutionNotes: `Status updated to ${status} by admin.` });
      showToast('Ticket status updated', 'success');
      load();
    } catch (err) {
      showToast(getErrorMessage(err), 'error');
    }
  };

  const body = (
    <div className="grid lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <div className="card p-6">
          <div className="flex items-center gap-2 font-bold text-slate-900 mb-4">
            <HelpCircle className="w-5 h-5 text-brand-600" /> Frequently Asked Questions
          </div>
          {loading ? <LoadingState /> : error ? (
            <div className="rounded-xl bg-amber-50 border border-amber-200 p-4 flex items-start gap-3 text-sm text-amber-900">
              <ServerOff className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold">Help Centre service unavailable</p>
                <p className="text-amber-800 mt-0.5">{error}</p>
              </div>
            </div>
          ) : (
            <div className="space-y-2.5">
              {faqs.map((faq) => (
                <div key={faq.id} className="rounded-xl border border-slate-200 overflow-hidden">
                  <button
                    onClick={() => setOpenFaq(openFaq === faq.id ? null : faq.id)}
                    className="w-full px-4 py-3 text-left flex items-center justify-between gap-3 bg-white hover:bg-slate-50"
                  >
                    <div>
                      <span className="text-[11px] font-bold uppercase text-brand-600">{faq.category}</span>
                      <p className="text-sm font-semibold text-slate-900">{faq.question}</p>
                    </div>
                    {openFaq === faq.id ? <ChevronUp className="w-4 h-4 shrink-0" /> : <ChevronDown className="w-4 h-4 shrink-0" />}
                  </button>
                  {openFaq === faq.id && (
                    <div className="px-4 py-3 text-sm text-slate-600 bg-slate-50 border-t border-slate-200">
                      {faq.answer}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        {user && (
          <div className="card p-6">
            <h3 className="font-bold text-slate-900 mb-4">Support Requests</h3>
            {tickets.length === 0 ? (
              <EmptyState title="No support tickets" subtitle="Submit a request on the right if you need help." />
            ) : (
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div key={t.id} className="p-4 rounded-xl border border-slate-200 flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="font-bold text-sm text-slate-900">#{t.id} · {t.subject}</p>
                        <Badge variant={t.status === 'RESOLVED' ? 'green' : t.status === 'IN_PROGRESS' ? 'amber' : 'blue'}>{t.status}</Badge>
                        <Badge variant={t.priority === 'HIGH' ? 'red' : 'slate'}>{t.priority}</Badge>
                      </div>
                      <p className="text-sm text-slate-600 mt-1">{t.description}</p>
                      <p className="text-xs text-slate-400 mt-1">{t.userName} ({t.userRole}) · {t.category} · {new Date(t.createdAt).toLocaleDateString()}</p>
                    </div>
                    {user.role === 'ADMIN' && (
                      <select
                        className="input-field !w-auto !py-1.5 text-xs"
                        value={t.status}
                        onChange={(e) => updateTicketStatus(t.id, e.target.value)}
                      >
                        <option value="OPEN">OPEN</option>
                        <option value="IN_PROGRESS">IN_PROGRESS</option>
                        <option value="RESOLVED">RESOLVED</option>
                      </select>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>

      <div className="space-y-5">
        {user && (
          <form onSubmit={submitTicket} className="card p-5 space-y-3">
            <div className="flex items-center gap-2 font-bold text-slate-900">
              <LifeBuoy className="w-4 h-4 text-brand-600" /> Raise Support Ticket
            </div>
            <div>
              <label className="label">Category</label>
              <select className="input-field" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                <option>Attendance</option><option>Results & Grades</option><option>Courses</option><option>Account</option><option>Technical</option>
              </select>
            </div>
            <div>
              <label className="label">Priority</label>
              <select className="input-field" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}>
                <option value="LOW">Low</option><option value="MEDIUM">Medium</option><option value="HIGH">High</option>
              </select>
            </div>
            <div>
              <label className="label">Subject</label>
              <input required className="input-field" value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Brief summary" />
            </div>
            <div>
              <label className="label">Description</label>
              <textarea required rows={4} className="input-field" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Describe your issue..." />
            </div>
            <button type="submit" className="btn-primary w-full">Submit Ticket</button>
          </form>
        )}
        <div className="card p-5 text-sm text-slate-600 space-y-1.5">
          <p className="font-bold text-slate-900">Academic Support Desk</p>
          <p>Email: support@edupulse.edu</p>
          <p>Hours: Mon–Sat, 9:00 AM – 5:30 PM</p>
          <p>Location: Admin Block, Room 104</p>
        </div>
      </div>
    </div>
  );

  return user ? (
    <DashboardLayout title="Help Centre" subtitle="FAQs, support requests, and academic assistance">{body}</DashboardLayout>
  ) : (
    <div className="min-h-screen bg-slate-50 p-6 max-w-6xl mx-auto">
      <h1 className="text-2xl font-extrabold text-slate-900 mb-6">EduPulse Help Centre</h1>
      {body}
    </div>
  );
};
