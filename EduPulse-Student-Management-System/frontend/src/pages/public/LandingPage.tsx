import React from 'react';
import { Link } from 'react-router-dom';
import {
  ShieldCheck, BarChart3, BellRing, Users, GraduationCap, BookOpen,
  ArrowRight, Activity, CheckCircle2, Layers,
} from 'lucide-react';

export const LandingPage: React.FC = () => {
  const features = [
    { icon: <GraduationCap className="w-5 h-5" />, title: 'Unified Academic Management', desc: 'Manage students, faculty, departments, semesters, courses, and enrollments from one role-based platform.' },
    { icon: <Activity className="w-5 h-5" />, title: 'Transparent Risk Prediction', desc: 'Deterministic rule-based risk engine flags LOW, MEDIUM, and HIGH risk students with clear reasons and actions.' },
    { icon: <BarChart3 className="w-5 h-5" />, title: 'Academic Intelligence', desc: 'Interactive Recharts dashboards for pass percentage, internal vs external marks, and attendance vs score trends.' },
    { icon: <BellRing className="w-5 h-5" />, title: 'Kafka-Driven Notifications', desc: 'Event-driven alerts for registration, course enrollment, low attendance, published marks, and interventions.' },
    { icon: <ShieldCheck className="w-5 h-5" />, title: 'JWT & Role-Based Security', desc: 'Spring Security + BCrypt + API Gateway JWT enforcement with strict student data isolation.' },
    { icon: <Layers className="w-5 h-5" />, title: '7 Independent Microservices', desc: 'Auth, Student, Faculty, Course, Attendance, Result, and Notification services behind Spring Cloud Gateway.' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">
      <header className="sticky top-0 z-30 bg-white/85 backdrop-blur border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-600 to-accent-500 flex items-center justify-center font-extrabold text-white shadow">
              EP
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">EduPulse</span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/help" className="text-sm font-semibold text-slate-600 hover:text-slate-900 hidden sm:inline">Help Centre</Link>
            <Link to="/login" className="btn-secondary">Sign In</Link>
            <Link to="/register" className="btn-primary">Register <ArrowRight className="w-4 h-4" /></Link>
          </div>
        </div>
      </header>

      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-brand-900 to-slate-900 text-white">
        <div className="max-w-7xl mx-auto px-6 py-20 lg:py-28 grid lg:grid-cols-2 gap-12 items-center">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full bg-white/10 border border-white/20 px-3.5 py-1 text-xs font-semibold text-sky-200 mb-6">
              Wipro TalentNext Full Stack Capstone Project
            </span>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight leading-tight">
              Intelligent Student Success & Academic Management
            </h1>
            <p className="mt-5 text-lg text-slate-300 leading-relaxed max-w-xl">
              EduPulse connects students, faculty, and administrators with real-time attendance tracking,
              marks & grade automation, rule-based academic risk detection, faculty interventions, and Kafka-driven alerts.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/login" className="inline-flex items-center gap-2 rounded-xl bg-white text-brand-900 font-bold px-6 py-3 hover:bg-sky-50 transition shadow-lg">
                Launch Portal <ArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/register" className="inline-flex items-center gap-2 rounded-xl bg-white/10 border border-white/25 text-white font-semibold px-6 py-3 hover:bg-white/20 transition">
                Student Registration
              </Link>
            </div>
            <div className="mt-8 flex flex-wrap gap-6 text-xs text-slate-300">
              {['React + TypeScript', 'Spring Boot 4 Microservices', 'MySQL 8.0', 'Apache Kafka KRaft'].map((t) => (
                <span key={t} className="inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-400" /> {t}
                </span>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <Users className="w-7 h-7 text-sky-300 mb-3" />
              <p className="text-3xl font-extrabold">3</p>
              <p className="text-sm text-slate-300 mt-1">Role-Based Portals (Admin, Faculty, Student)</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <Layers className="w-7 h-7 text-indigo-300 mb-3" />
              <p className="text-3xl font-extrabold">8</p>
              <p className="text-sm text-slate-300 mt-1">Microservices incl. Spring Cloud Gateway</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <BellRing className="w-7 h-7 text-amber-300 mb-3" />
              <p className="text-3xl font-extrabold">7</p>
              <p className="text-sm text-slate-300 mt-1">Kafka Event Topics for Live Academic Alerts</p>
            </div>
            <div className="rounded-2xl bg-white/10 backdrop-blur border border-white/15 p-5">
              <BookOpen className="w-7 h-7 text-emerald-300 mb-3" />
              <p className="text-3xl font-extrabold">100%</p>
              <p className="text-sm text-slate-300 mt-1">Transparent Rule-Based Risk Scoring</p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-6 py-16">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <h2 className="text-3xl font-extrabold text-slate-900">Built Like a Production University Platform</h2>
          <p className="text-slate-600 mt-2">Every button, form, report, and notification is backed by live REST APIs, MySQL 8 schemas, and Apache Kafka events.</p>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {features.map((f) => (
            <div key={f.title} className="card p-6 hover:shadow-md transition-shadow">
              <div className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 flex items-center justify-center mb-4">
                {f.icon}
              </div>
              <h3 className="text-base font-bold text-slate-900">{f.title}</h3>
              <p className="text-sm text-slate-600 mt-2 leading-relaxed">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="mt-auto border-t border-slate-200 bg-white py-6 px-6 text-center text-sm text-slate-500">
        EduPulse – Intelligent Student Success & Academic Management Platform · Wipro TalentNext Capstone
      </footer>
    </div>
  );
};
