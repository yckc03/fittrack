// ============================================
// MAIN APP COMPONENT
// ============================================

import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AppProviders } from './contexts/Providers';
import { bootText } from './lib/bootText';
import { LegalScreen } from './screens/LegalScreen';
import { useAuthStore } from './stores/authStore';
import { useSettingsStore } from './stores/settingsStore';
import { Layout } from './components/Layout';
import { LoginScreen } from './screens/LoginScreen';
import { RegisterScreen } from './screens/RegisterScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { WorkoutScreen } from './screens/WorkoutScreen';
import { ActiveWorkoutScreen } from './screens/ActiveWorkoutScreen';
import { ProgramsScreen } from './screens/ProgramsScreen';
import { ProgramBuilderScreen } from './screens/ProgramBuilderScreen';
import { ExerciseLibraryScreen } from './screens/ExerciseLibraryScreen';
import { ProgressScreen } from './screens/ProgressScreen';
import { MuscleMapScreen } from './screens/MuscleMapScreen';
import { BodyTrackingScreen } from './screens/BodyTrackingScreen';
import { CardioScreen } from './screens/CardioScreen';
import { GoalsScreen } from './screens/GoalsScreen';
import { BadgesScreen } from './screens/BadgesScreen';
import { SettingsScreen } from './screens/SettingsScreen';
import { ProfileScreen } from './screens/ProfileScreen';
import { ForgotPasswordScreen } from './screens/ForgotPasswordScreen';
import { ResetPasswordScreen } from './screens/ResetPasswordScreen';
import { AdminDashboardScreen } from './screens/AdminDashboardScreen';
import './App.css';

// Protected route wrapper
const ProtectedRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initializing } = useAuthStore();

  if (initializing) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>{bootText('loading')}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  return <>{children}</>;
};

// Public route wrapper (redirects authenticated users)
const PublicRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initializing } = useAuthStore();

  if (initializing) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>{bootText('loading')}</p>
      </div>
    );
  }

  if (user) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

// Admin route wrapper (requires admin or owner role)
const AdminRoute: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { user, initializing } = useAuthStore();

  if (initializing) {
    return (
      <div className="app-loading">
        <div className="loading-spinner"></div>
        <p>{bootText('loading')}</p>
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== 'owner' && user.role !== 'admin') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
};

const App: React.FC = () => {
  const { user } = useAuthStore();
  const { fetchSettings } = useSettingsStore();

  // Fetch settings on auth change
  useEffect(() => {
    if (user) {
      fetchSettings();
    }
  }, [user, fetchSettings]);

  // Let op: hier GEEN laadscherm tonen. AppProviders roept initialize() aan
  // en toont zelf het laadscherm tot de sessiecontrole klaar is.
  return (
    <AppProviders>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <Routes>
          {/* Public routes */}
          <Route path="/terms" element={<LegalScreen doc="terms" />} />
          <Route path="/privacy" element={<LegalScreen doc="privacy" />} />
          <Route
            path="/login"
            element={
              <PublicRoute>
                <LoginScreen />
              </PublicRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicRoute>
                <RegisterScreen />
              </PublicRoute>
            }
          />
          <Route
            path="/forgot-password"
            element={
              <PublicRoute>
                <ForgotPasswordScreen />
              </PublicRoute>
            }
          />
          <Route
            path="/reset-password"
            element={
              <PublicRoute>
                <ResetPasswordScreen />
              </PublicRoute>
            }
          />

          {/* Protected routes */}
          <Route
            path="/*"
            element={
              <ProtectedRoute>
                <Layout />
              </ProtectedRoute>
            }
          >
            <Route index element={<DashboardScreen />} />
            <Route path="onboarding" element={<OnboardingScreen />} />
            <Route path="workout" element={<WorkoutScreen />} />
            <Route path="workout/active/:workoutId?" element={<ActiveWorkoutScreen />} />
            <Route path="programs" element={<ProgramsScreen />} />
            <Route path="programs/builder/:programId?" element={<ProgramBuilderScreen />} />
            <Route path="exercises" element={<ExerciseLibraryScreen />} />
            <Route path="progress" element={<ProgressScreen />} />
            <Route path="muscle-map" element={<MuscleMapScreen />} />
            <Route path="body" element={<BodyTrackingScreen />} />
            <Route path="cardio" element={<CardioScreen />} />
            <Route path="goals" element={<GoalsScreen />} />
            <Route path="badges" element={<BadgesScreen />} />
            <Route path="settings" element={<SettingsScreen />} />
            <Route path="profile" element={<ProfileScreen />} />
          </Route>

          {/* Admin routes */}
          <Route
            path="/admin/*"
            element={
              <AdminRoute>
                <AdminDashboardScreen />
              </AdminRoute>
            }
          />
        </Routes>
      </BrowserRouter>
    </AppProviders>
  );
};

export default App;