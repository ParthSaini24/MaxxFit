import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { ThemeProvider } from './context/ThemeContext';
import AppLayout from './components/AppLayout';
import Login from './pages/Login';
import Signup from './pages/Signup';
import VerifyEmail from './pages/VerifyEmail';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Onboarding from './pages/Onboarding';
import Dashboard from './pages/Dashboard';
import CalorieCalculator from './pages/CalorieCalculator';
import MealPlan from './pages/MealPlan';
import WorkoutPlan from './pages/WorkoutPlan';
import ProgressTracking from './pages/ProgressTracking';
import Profile from './pages/Profile';
import WaterIntake from './pages/WaterIntake';
import SleepTracking from './pages/SleepTracking';
import AICoach from './pages/AICoach';
import Analytics from './pages/Analytics';
import Challenges from './pages/Challenges';
import FitnessTwin from './pages/FitnessTwin';

function App() {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider>
          <Routes>
            {/* Public Routes */}
            <Route path="/login" element={<Login />} />
            <Route path="/signup" element={<Signup />} />
            <Route path="/verify-email" element={<VerifyEmail />} />
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/reset-password" element={<ResetPassword />} />

            {/* Protected Onboarding Route */}
            <Route
              path="/onboard"
              element={
                <ProtectedRoute onboardingRoute={true}>
                  <Onboarding />
                </ProtectedRoute>
              }
            />

            {/* Protected App Routes wrapped in AppLayout */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Dashboard />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/calculator"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <CalorieCalculator />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/meal-plan"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <MealPlan />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/workout-plan"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <WorkoutPlan />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/progress"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <ProgressTracking />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/water"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <WaterIntake />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/sleep"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <SleepTracking />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/ai-coach"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <AICoach />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/analytics"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Analytics />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/challenges"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Challenges />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/fitness-twin"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <FitnessTwin />
                  </AppLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <AppLayout>
                    <Profile />
                  </AppLayout>
                </ProtectedRoute>
              }
            />

            <Route path="/coach" element={<Navigate to="/ai-coach" replace />} />
            <Route path="/twin" element={<Navigate to="/fitness-twin" replace />} />

            {/* Default Redirect */}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
}

export default App;
