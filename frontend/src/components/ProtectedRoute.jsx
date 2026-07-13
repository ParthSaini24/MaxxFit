import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const ProtectedRoute = ({ children, onboardingRoute = false }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen items-center justify-center bg-navy text-snow">
        <div className="h-12 w-12 animate-spin rounded-full border-4 border-gold border-t-transparent"></div>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Redirect to onboarding if not onboarded and not on onboarding route
  if (!user.isOnboarded && !onboardingRoute) {
    return <Navigate to="/onboard" replace />;
  }

  // Redirect to dashboard if already onboarded and trying to access onboarding page
  if (user.isOnboarded && onboardingRoute) {
    return <Navigate to="/dashboard" replace />;
  }

  return children;
};

export default ProtectedRoute;
