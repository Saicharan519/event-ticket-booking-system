import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, MotionConfig, motion } from 'framer-motion';
import { AuthProvider } from './context/AuthContext';
import { CityProvider } from './context/CityContext';
import { ToastProvider } from './context/ToastContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ProtectedRoute } from './components/layout/ProtectedRoute';
import { AdminRoute } from './components/layout/AdminRoute';
import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { EventsPage } from './pages/EventsPage';
import { EventDetailsPage } from './pages/EventDetailsPage';
import { MyBookingsPage } from './pages/MyBookingsPage';
import { AdminEventsPage } from './pages/AdminEventsPage';
import { PAGE_VARIANTS } from './lib/motion';

function PageTransition({ children }: { children: React.ReactNode }) {
  return (
    <motion.div
      variants={PAGE_VARIANTS}
      initial="initial"
      animate="animate"
      exit="exit"
    >
      {children}
    </motion.div>
  );
}

export function AppRoutes() {
  const location = useLocation();
  const { pathname } = location;
  const hideFooter =
    pathname.startsWith('/admin') ||
    pathname === '/login' ||
    pathname === '/register';

  return (
    <div className="flex min-h-screen flex-col bg-canvas">
      <Navbar />
      <div className="flex-1">
        <AnimatePresence mode="wait">
          <Routes location={location} key={pathname}>
            <Route
              path="/"
              element={
                <PageTransition>
                  <LandingPage />
                </PageTransition>
              }
            />
            <Route
              path="/login"
              element={
                <PageTransition>
                  <LoginPage />
                </PageTransition>
              }
            />
            <Route
              path="/register"
              element={
                <PageTransition>
                  <RegisterPage />
                </PageTransition>
              }
            />

            <Route element={<ProtectedRoute />}>
              <Route
                path="/events"
                element={
                  <PageTransition>
                    <EventsPage />
                  </PageTransition>
                }
              />
              <Route
                path="/events/:id"
                element={
                  <PageTransition>
                    <EventDetailsPage />
                  </PageTransition>
                }
              />
              <Route
                path="/my-bookings"
                element={
                  <PageTransition>
                    <MyBookingsPage />
                  </PageTransition>
                }
              />
              <Route element={<AdminRoute />}>
                <Route
                  path="/admin/events"
                  element={
                    <PageTransition>
                      <AdminEventsPage />
                    </PageTransition>
                  }
                />
              </Route>
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AnimatePresence>
      </div>
      {!hideFooter && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <AuthProvider>
          <CityProvider>
            <ToastProvider>
              <AppRoutes />
            </ToastProvider>
          </CityProvider>
        </AuthProvider>
      </BrowserRouter>
    </MotionConfig>
  );
}
