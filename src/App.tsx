import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AccessibilityProvider } from '@/contexts/AccessibilityContext';
import { AuthProvider } from '@/contexts/AuthContext';
import { ToastProvider } from '@/contexts/ToastContext';
import { AppShell } from '@/components/AppShell';
import { PageTransition } from '@/components/PageTransition';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { PatientDashboardPage } from '@/pages/PatientDashboardPage';
import { TriagePage } from '@/pages/TriagePage';
import { AppointmentsPage } from '@/pages/AppointmentsPage';
import { DoctorChatPage } from '@/pages/DoctorChatPage';
import { RecordsPage } from '@/pages/RecordsPage';
import { McCertificatePage } from '@/pages/McCertificatePage';
import { BillingPage } from '@/pages/BillingPage';
import { DoctorDashboardPage } from '@/pages/DoctorDashboardPage';
import { DoctorWorkbenchPage } from '@/pages/DoctorWorkbenchPage';
import { FindGPPage } from '@/pages/FindGPPage';
import { ProfilePage } from '@/pages/ProfilePage';

export default function App() {
  return (
    <AccessibilityProvider>
      <ToastProvider>
        <AuthProvider>
          <BrowserRouter>
            <AppShell>
              <PageTransition>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route path="/find-gp" element={<FindGPPage />} />

                <Route
                  path="/dashboard"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <PatientDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/triage"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <TriagePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/appointments"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <AppointmentsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chat"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <DoctorChatPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/chat/:id"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <DoctorChatPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/records"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <RecordsPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/records/mc/:id"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <McCertificatePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/billing/:id"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <BillingPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute requiredRole="patient">
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/doctor"
                  element={
                    <ProtectedRoute requiredRole="doctor">
                      <DoctorDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/doctor/consult/:id"
                  element={
                    <ProtectedRoute requiredRole="doctor">
                      <DoctorWorkbenchPage />
                    </ProtectedRoute>
                  }
                />

                {/* 兼容旧版路由 */}
                <Route path="/symptoms" element={<Navigate to="/triage" replace />} />
                <Route path="/SymptomDeclaration" element={<Navigate to="/triage" replace />} />
                <Route path="/doctor/chat" element={<Navigate to="/doctor" replace />} />
                <Route path="/Login" element={<Navigate to="/login" replace />} />
                <Route path="/LoginUser" element={<Navigate to="/login" replace />} />
                <Route path="/LoginDoctor" element={<Navigate to="/login?role=doctor" replace />} />
                <Route path="/Register" element={<Navigate to="/register" replace />} />
                <Route path="/FindGP" element={<Navigate to="/find-gp" replace />} />
                <Route path="/About" element={<Navigate to="/about" replace />} />
                <Route path="/selection" element={<Navigate to="/dashboard" replace />} />
                <Route path="/doctorchat" element={<Navigate to="/chat" replace />} />
                <Route path="/doctorselection" element={<Navigate to="/doctor" replace />} />
                <Route path="/doctorsidechat" element={<Navigate to="/doctor" replace />} />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
              </PageTransition>
            </AppShell>
          </BrowserRouter>
        </AuthProvider>
      </ToastProvider>
    </AccessibilityProvider>
  );
}
