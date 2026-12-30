import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ProtectedRoute } from './routes/ProtectedRoute';

import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage, ResetPasswordPage } from './pages/public/PasswordPages';

import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminStudentsPage } from './pages/admin/AdminStudentsPage';
import { AdminFacultyPage } from './pages/admin/AdminFacultyPage';
import { AdminDepartmentsPage } from './pages/admin/AdminDepartmentsPage';
import { AdminCoursesPage } from './pages/admin/AdminCoursesPage';
import { AdminEnrollmentsPage } from './pages/admin/AdminEnrollmentsPage';
import { AdminAttendanceOverview } from './pages/admin/AdminAttendanceOverview';
import { AdminResultsPage } from './pages/admin/AdminResultsPage';

import { FacultyDashboard } from './pages/faculty/FacultyDashboard';
import { FacultyAttendancePage } from './pages/faculty/FacultyAttendancePage';
import { FacultyMarksPage } from './pages/faculty/FacultyMarksPage';
import { FacultyInterventionsPage } from './pages/faculty/FacultyInterventionsPage';
import { FacultyCoursesPage, FacultyStudentsPage } from './pages/faculty/FacultySimplePages';

import { StudentDashboard } from './pages/student/StudentDashboard';
import { StudentProfilePage } from './pages/student/StudentProfilePage';
import { StudentCoursesPage } from './pages/student/StudentCoursesPage';
import { StudentAttendancePage, StudentResultsPage, StudentPerformancePage } from './pages/student/StudentAcademicPages';

import { NotificationsPage } from './pages/shared/NotificationsPage';
import { HelpCentrePage } from './pages/shared/HelpCentrePage';
import { SettingsPage } from './pages/shared/SettingsPage';

export function App() {
  return (
    <ToastProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            {/* Public */}
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/forgot-password" element={<ForgotPasswordPage />} />
            <Route path="/reset-password" element={<ResetPasswordPage />} />
            <Route path="/help" element={<HelpCentrePage />} />

            {/* Admin */}
            <Route path="/admin/dashboard" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/analytics" element={<ProtectedRoute roles={['ADMIN']}><AdminDashboard /></ProtectedRoute>} />
            <Route path="/admin/students" element={<ProtectedRoute roles={['ADMIN']}><AdminStudentsPage /></ProtectedRoute>} />
            <Route path="/admin/faculty" element={<ProtectedRoute roles={['ADMIN']}><AdminFacultyPage /></ProtectedRoute>} />
            <Route path="/admin/departments" element={<ProtectedRoute roles={['ADMIN']}><AdminDepartmentsPage /></ProtectedRoute>} />
            <Route path="/admin/courses" element={<ProtectedRoute roles={['ADMIN']}><AdminCoursesPage /></ProtectedRoute>} />
            <Route path="/admin/enrollments" element={<ProtectedRoute roles={['ADMIN']}><AdminEnrollmentsPage /></ProtectedRoute>} />
            <Route path="/admin/attendance" element={<ProtectedRoute roles={['ADMIN']}><AdminAttendanceOverview /></ProtectedRoute>} />
            <Route path="/admin/results" element={<ProtectedRoute roles={['ADMIN']}><AdminResultsPage /></ProtectedRoute>} />

            {/* Faculty */}
            <Route path="/faculty/dashboard" element={<ProtectedRoute roles={['FACULTY']}><FacultyDashboard /></ProtectedRoute>} />
            <Route path="/faculty/courses" element={<ProtectedRoute roles={['FACULTY']}><FacultyCoursesPage /></ProtectedRoute>} />
            <Route path="/faculty/students" element={<ProtectedRoute roles={['FACULTY']}><FacultyStudentsPage /></ProtectedRoute>} />
            <Route path="/faculty/attendance" element={<ProtectedRoute roles={['FACULTY']}><FacultyAttendancePage /></ProtectedRoute>} />
            <Route path="/faculty/marks" element={<ProtectedRoute roles={['FACULTY']}><FacultyMarksPage /></ProtectedRoute>} />
            <Route path="/faculty/interventions" element={<ProtectedRoute roles={['FACULTY']}><FacultyInterventionsPage /></ProtectedRoute>} />

            {/* Student */}
            <Route path="/student/dashboard" element={<ProtectedRoute roles={['STUDENT']}><StudentDashboard /></ProtectedRoute>} />
            <Route path="/student/profile" element={<ProtectedRoute roles={['STUDENT']}><StudentProfilePage /></ProtectedRoute>} />
            <Route path="/student/courses" element={<ProtectedRoute roles={['STUDENT']}><StudentCoursesPage /></ProtectedRoute>} />
            <Route path="/student/attendance" element={<ProtectedRoute roles={['STUDENT']}><StudentAttendancePage /></ProtectedRoute>} />
            <Route path="/student/results" element={<ProtectedRoute roles={['STUDENT']}><StudentResultsPage /></ProtectedRoute>} />
            <Route path="/student/marks" element={<ProtectedRoute roles={['STUDENT']}><StudentResultsPage /></ProtectedRoute>} />
            <Route path="/student/performance" element={<ProtectedRoute roles={['STUDENT']}><StudentPerformancePage /></ProtectedRoute>} />

            {/* Shared */}
            <Route path="/notifications" element={<ProtectedRoute><NotificationsPage /></ProtectedRoute>} />
            <Route path="/student/notifications" element={<ProtectedRoute roles={['STUDENT']}><NotificationsPage /></ProtectedRoute>} />
            <Route path="/faculty/notifications" element={<ProtectedRoute roles={['FACULTY']}><NotificationsPage /></ProtectedRoute>} />
            <Route path="/settings" element={<ProtectedRoute><SettingsPage /></ProtectedRoute>} />

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ToastProvider>
  );
}

export default App;
