import React from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Role } from '../types';

interface Props {
  roles?: Role[];
  children: React.ReactNode;
}

export const ProtectedRoute: React.FC<Props> = ({ roles, children }) => {
  const { user, token } = useAuth();
  if (!token || !user) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    const dest = user.role === 'ADMIN' ? '/admin/dashboard'
      : user.role === 'FACULTY' ? '/faculty/dashboard' : '/student/dashboard';
    return <Navigate to={dest} replace />;
  }
  return <>{children}</>;
};
