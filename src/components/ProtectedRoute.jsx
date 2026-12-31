import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, isLoading, pendingRedirect } = useAuth();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-paper text-ink">
        <div role="status" className="w-56">
          <p className="mb-3 text-base font-medium text-ink">Checking your session</p>
          <div className="line-loader" />
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (pendingRedirect) {
      return <Navigate to={pendingRedirect} replace />;
    }
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
