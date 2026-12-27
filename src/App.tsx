import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from '@/contexts/AuthContext';
import { Navbar } from '@/components/Navbar';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { HomePage } from '@/pages/HomePage';
import { AboutPage } from '@/pages/AboutPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { PatientDashboardPage } from '@/pages/PatientDashboardPage';
import { DoctorDashboardPage } from '@/pages/DoctorDashboardPage';
import { SymptomDeclarationPage } from '@/pages/SymptomDeclarationPage';
import { DoctorChatPage } from '@/pages/DoctorChatPage';
import { DoctorSideChatPage } from '@/pages/DoctorSideChatPage';
import { FindGPPage } from '@/pages/FindGPPage';
import { PaymentPage } from '@/pages/PaymentPage';
import { ProfilePage } from '@/pages/ProfilePage';

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="flex min-h-screen flex-col bg-slate-50">
          <Navbar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8 sm:px-6">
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
                path="/symptoms"
                element={
                  <ProtectedRoute requiredRole="patient">
                    <SymptomDeclarationPage />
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
                path="/payment/*"
                element={
                  <ProtectedRoute requiredRole="patient">
                    <PaymentPage />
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
                path="/doctor/chat"
                element={
                  <ProtectedRoute requiredRole="doctor">
                    <DoctorSideChatPage />
                  </ProtectedRoute>
                }
              />

              {/* 兼容旧路由跳转 */}
              <Route path="/Login" element={<Navigate to="/login" replace />} />
              <Route path="/LoginUser" element={<Navigate to="/login" replace />} />
              <Route path="/LoginDoctor" element={<Navigate to="/login?role=doctor" replace />} />
              <Route path="/Register" element={<Navigate to="/register" replace />} />
              <Route path="/FindGP" element={<Navigate to="/find-gp" replace />} />
              <Route path="/About" element={<Navigate to="/about" replace />} />
              <Route path="/selection" element={<Navigate to="/dashboard" replace />} />
              <Route path="/SymptomDeclaration" element={<Navigate to="/symptoms" replace />} />
              <Route path="/doctorchat" element={<Navigate to="/chat" replace />} />
              <Route path="/doctorselection" element={<Navigate to="/doctor" replace />} />
              <Route path="/doctorsidechat" element={<Navigate to="/doctor/chat" replace />} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </main>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
