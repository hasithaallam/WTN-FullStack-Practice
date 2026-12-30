import React, { useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard, Users, GraduationCap, Building2, BookOpen, ClipboardCheck,
  CalendarCheck, Award, BarChart3, Bell, HelpCircle, Settings, LogOut,
  Menu, X, ShieldAlert, UserCircle, Activity, FileSpreadsheet,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface NavItem { label: string; to: string; icon: React.ReactNode; badge?: number; }

export const DashboardLayout: React.FC<{ title: string; subtitle?: string; children: React.ReactNode }> = ({
  title, subtitle, children,
}) => {
  const { user, logout, unreadCount } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: NavItem[] = user?.role === 'ADMIN' ? [
    { label: 'Dashboard', to: '/admin/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Students', to: '/admin/students', icon: <GraduationCap className="w-4 h-4" /> },
    { label: 'Faculty', to: '/admin/faculty', icon: <Users className="w-4 h-4" /> },
    { label: 'Departments', to: '/admin/departments', icon: <Building2 className="w-4 h-4" /> },
    { label: 'Courses', to: '/admin/courses', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Enrollments', to: '/admin/enrollments', icon: <ClipboardCheck className="w-4 h-4" /> },
    { label: 'Attendance', to: '/admin/attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { label: 'Exams & Results', to: '/admin/results', icon: <Award className="w-4 h-4" /> },
    { label: 'Risk & Analytics', to: '/admin/analytics', icon: <BarChart3 className="w-4 h-4" /> },
    { label: 'Notifications', to: '/notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { label: 'Help Centre', to: '/help', icon: <HelpCircle className="w-4 h-4" /> },
    { label: 'Account Settings', to: '/settings', icon: <Settings className="w-4 h-4" /> },
  ] : user?.role === 'FACULTY' ? [
    { label: 'Dashboard', to: '/faculty/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'Assigned Courses', to: '/faculty/courses', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'Students', to: '/faculty/students', icon: <GraduationCap className="w-4 h-4" /> },
    { label: 'Attendance', to: '/faculty/attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { label: 'Marks & Results', to: '/faculty/marks', icon: <FileSpreadsheet className="w-4 h-4" /> },
    { label: 'Risk & Interventions', to: '/faculty/interventions', icon: <ShieldAlert className="w-4 h-4" /> },
    { label: 'Notifications', to: '/notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { label: 'Help Centre', to: '/help', icon: <HelpCircle className="w-4 h-4" /> },
    { label: 'Profile Settings', to: '/settings', icon: <Settings className="w-4 h-4" /> },
  ] : [
    { label: 'Dashboard', to: '/student/dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { label: 'My Profile', to: '/student/profile', icon: <UserCircle className="w-4 h-4" /> },
    { label: 'My Courses', to: '/student/courses', icon: <BookOpen className="w-4 h-4" /> },
    { label: 'My Attendance', to: '/student/attendance', icon: <CalendarCheck className="w-4 h-4" /> },
    { label: 'Marks & Results', to: '/student/results', icon: <Award className="w-4 h-4" /> },
    { label: 'Performance & Risk', to: '/student/performance', icon: <Activity className="w-4 h-4" /> },
    { label: 'Notifications', to: '/notifications', icon: <Bell className="w-4 h-4" />, badge: unreadCount },
    { label: 'Help Centre', to: '/help', icon: <HelpCircle className="w-4 h-4" /> },
    { label: 'Account Settings', to: '/settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-100">
      <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-800">
        <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-brand-500 to-accent-500 flex items-center justify-center font-extrabold text-white shadow">
          EP
        </div>
        <div className="min-w-0">
          <p className="text-base font-bold tracking-tight leading-none">EduPulse</p>
          <p className="text-[11px] text-slate-400 mt-1 uppercase tracking-wider">{user?.role} Portal</p>
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
        {navItems.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={() => setMobileOpen(false)}
            className={({ isActive }) =>
              `flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${
                isActive
                  ? 'bg-brand-600 text-white shadow-sm'
                  : 'text-slate-300 hover:bg-slate-800 hover:text-white'
              }`
            }
          >
            {item.icon}
            <span className="flex-1 truncate">{item.label}</span>
            {item.badge !== undefined && item.badge > 0 && (
              <span className="px-2 py-0.5 text-[11px] font-bold rounded-full bg-rose-500 text-white">
                {item.badge}
              </span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className="p-3 border-t border-slate-800">
        <div className="px-3 py-2.5 rounded-xl bg-slate-800/80 mb-2">
          <p className="text-sm font-semibold truncate">{user?.fullName}</p>
          <p className="text-xs text-slate-400 truncate">{user?.email}</p>
        </div>
        <button
          onClick={handleLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-xl text-sm font-semibold text-rose-300 hover:bg-rose-500/15 hover:text-rose-200 transition"
        >
          <LogOut className="w-4 h-4" /> Sign Out
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="relative w-64 max-w-[80vw] h-full z-50">
            <button onClick={() => setMobileOpen(false)} className="absolute top-4 right-3 text-slate-300 hover:text-white">
              <X className="w-5 h-5" />
            </button>
            {sidebarContent}
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col min-w-0">
        <header className="sticky top-0 z-20 bg-white/90 backdrop-blur border-b border-slate-200 px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <button onClick={() => setMobileOpen(true)} className="lg:hidden p-2 rounded-lg text-slate-600 hover:bg-slate-100">
              <Menu className="w-5 h-5" />
            </button>
            <div className="min-w-0">
              <h1 className="text-lg sm:text-xl font-bold text-slate-900 truncate">{title}</h1>
              {subtitle && <p className="text-xs sm:text-sm text-slate-500 truncate">{subtitle}</p>}
            </div>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => navigate('/notifications')}
              className="relative p-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-600"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-rose-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount > 9 ? '9+' : unreadCount}
                </span>
              )}
            </button>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-[1400px] w-full mx-auto">
          {children}
        </main>
      </div>
    </div>
  );
};
