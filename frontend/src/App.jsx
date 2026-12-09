import React, { Suspense, lazy } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AdminAuthProvider } from './context/AdminAuthContext';
import ProtectedRoute from './components/auth/ProtectedRoute';
import AdminProtectedRoute from './components/admin/AdminProtectedRoute';
import MainLayout from './layouts/MainLayout';
import HomePage from './pages/HomePage';
import { PageLoader, RouteErrorBoundary } from './components/RouteSuspense';

// Lazy-loaded Passenger Pages
const RoutesPage = lazy(() => import('./pages/RoutesPage'));
const RouteDetailPage = lazy(() => import('./pages/RouteDetailPage'));
const FareCalculatorPage = lazy(() => import('./pages/FareCalculatorPage'));
const ReportIssuePage = lazy(() => import('./pages/ReportIssuePage'));
const MyReportsPage = lazy(() => import('./pages/MyReportsPage'));
const FeedbackPage = lazy(() => import('./pages/FeedbackPage'));
const LiveTrackingPage = lazy(() => import('./pages/LiveTrackingPage'));
const BookingPage = lazy(() => import('./pages/BookingPage'));
const PaymentPage = lazy(() => import('./pages/PaymentPage'));
const PaymentSuccessPage = lazy(() => import('./pages/PaymentSuccessPage'));
const PaymentFailedPage = lazy(() => import('./pages/PaymentFailedPage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));

// Lazy-loaded Admin Portal Layout & Pages
const AdminLayout = lazy(() => import('./layouts/AdminLayout'));
const AdminLoginPage = lazy(() => import('./pages/admin/AdminLoginPage'));
const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));
const AdminTrainsPage = lazy(() => import('./pages/admin/AdminTrainsPage'));
const AdminStationsPage = lazy(() => import('./pages/admin/AdminStationsPage'));
const AdminRoutesPage = lazy(() => import('./pages/admin/AdminRoutesPage'));
const AdminSchedulesPage = lazy(() => import('./pages/admin/AdminSchedulesPage'));
const AdminBookingsPage = lazy(() => import('./pages/admin/AdminBookingsPage'));
const AdminFaresPage = lazy(() => import('./pages/admin/AdminFaresPage'));
const AdminPassengersPage = lazy(() => import('./pages/admin/AdminPassengersPage'));
const AdminTrackingPage = lazy(() => import('./pages/admin/AdminTrackingPage'));
const AdminFeedbackPage = lazy(() => import('./pages/admin/AdminFeedbackPage'));
const AdminIssuesPage = lazy(() => import('./pages/admin/AdminIssuesPage'));
const AdminAnalyticsPage = lazy(() => import('./pages/admin/AdminAnalyticsPage'));
const AdminProfilePage = lazy(() => import('./pages/admin/AdminProfilePage'));

function App() {
  return (
    <AuthProvider>
      <AdminAuthProvider>
        <BrowserRouter>
          <RouteErrorBoundary>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                {/* Dedicated Admin Portal Routes */}
                <Route path="/admin/login" element={<AdminLoginPage />} />
                <Route
                  path="/admin"
                  element={
                    <AdminProtectedRoute>
                      <AdminLayout />
                    </AdminProtectedRoute>
                  }
                >
                  <Route index element={<Navigate to="/admin/dashboard" replace />} />
                  <Route path="dashboard" element={<AdminDashboardPage />} />
                  <Route path="trains" element={<AdminTrainsPage />} />
                  <Route path="stations" element={<AdminStationsPage />} />
                  <Route path="routes" element={<AdminRoutesPage />} />
                  <Route path="schedules" element={<AdminSchedulesPage />} />
                  <Route path="bookings" element={<AdminBookingsPage />} />
                  <Route path="fares" element={<AdminFaresPage />} />
                  <Route path="passengers" element={<AdminPassengersPage />} />
                  <Route path="tracking" element={<AdminTrackingPage />} />
                  <Route path="feedback" element={<AdminFeedbackPage />} />
                  <Route path="issues" element={<AdminIssuesPage />} />
                  <Route path="analytics" element={<AdminAnalyticsPage />} />
                  <Route path="profile" element={<AdminProfilePage />} />
                  <Route path="*" element={<Navigate to="/admin/dashboard" replace />} />
                </Route>

                {/* Passenger-Facing Website Routes */}
                <Route path="/" element={<MainLayout />}>
                  <Route index element={<HomePage />} />
                  <Route path="login" element={<LoginPage />} />
                  <Route path="register" element={<RegisterPage />} />
                  <Route
                    path="profile"
                    element={
                      <ProtectedRoute>
                        <ProfilePage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="live-tracking" element={<LiveTrackingPage />} />
                  <Route path="routes" element={<RoutesPage />} />
                  <Route path="routes/:id" element={<RouteDetailPage />} />
                  <Route
                    path="booking"
                    element={
                      <ProtectedRoute>
                        <BookingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="booking/:scheduleId"
                    element={
                      <ProtectedRoute>
                        <BookingPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="payment/:bookingId"
                    element={
                      <ProtectedRoute>
                        <PaymentPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="payment/success/:bookingId"
                    element={
                      <ProtectedRoute>
                        <PaymentSuccessPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="payment/failed/:bookingId"
                    element={
                      <ProtectedRoute>
                        <PaymentFailedPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="my-bookings"
                    element={
                      <ProtectedRoute>
                        <MyBookingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="my-bookings/:bookingId"
                    element={
                      <ProtectedRoute>
                        <BookingDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="fare-calculator" element={<FareCalculatorPage />} />
                  <Route path="report-issue" element={<ReportIssuePage />} />
                  <Route path="my-reports" element={<MyReportsPage />} />
                  <Route path="feedback" element={<FeedbackPage />} />
                  <Route path="*" element={<Navigate to="/" replace />} />
                </Route>
              </Routes>
            </Suspense>
          </RouteErrorBoundary>
        </BrowserRouter>
      </AdminAuthProvider>
    </AuthProvider>
  );
}

export default App;
