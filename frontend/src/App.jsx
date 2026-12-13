import { lazy, Suspense } from 'react';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import EventsPage from './pages/EventsPage.jsx';

const AdminEventEditPage = lazy(() => import('./pages/AdminEventEditPage.jsx'));
const BookingsPage = lazy(() => import('./pages/BookingsPage.jsx'));
const LoginPage = lazy(() => import('./pages/LoginPage.jsx'));
const RegisterPage = lazy(() => import('./pages/RegisterPage.jsx'));

function ProtectedRoute({ children }) {
  const { token } = useAuth();
  return token ? children : <Navigate to="/login" replace />;
}

function AdminRoute({ children }) {
  const { token, user } = useAuth();
  if (!token) return <Navigate to="/login" replace />;
  return user?.role === 'admin' ? children : <Navigate to="/" replace />;
}

function SiteLayout() {
  const { user, logout } = useAuth();

  return (
    <div className="min-h-screen">
      <header className="border-b border-white/10 bg-indigo-950 text-white">
        <nav className="mx-auto flex max-w-7xl items-center justify-between gap-6 px-5 py-4 sm:px-8">
          <Link to="/" className="flex min-w-0 items-center gap-3" aria-label="Festo home">
            <span className="grid h-10 w-10 shrink-0 place-items-center rounded-2xl bg-indigo-600 text-sm font-bold text-white shadow-lg shadow-indigo-950/30">
              F
            </span>
            <span className="text-lg font-bold leading-tight tracking-tight text-white">Festo</span>
            <span className="hidden rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs font-medium text-white/75 lg:inline-flex">
              Every celebration, one destination.
            </span>
          </Link>

          <div className="flex items-center gap-5 text-sm font-medium">
            <Link to="/" className="text-white/80 transition hover:text-[#ffad91]">
              Discover
            </Link>
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link to="/#admin-tools" className="hidden text-white/80 transition hover:text-[#ffad91] sm:inline">
                    Admin tools
                  </Link>
                )}
                <Link to="/bookings" className="hidden text-white/80 transition hover:text-[#ffad91] sm:inline">
                  My bookings
                </Link>
                <button
                  type="button"
                  onClick={logout}
                  className="rounded-full border border-white/20 px-4 py-2 text-white/85 transition hover:border-white/35 hover:bg-white/10"
                >
                  Sign out
                </button>
              </>
            ) : (
              <>
                <Link to="/login" className="hidden text-white/80 transition hover:text-[#ffad91] sm:inline">
                  Sign in
                </Link>
                <Link
                  to="/register"
                  className="rounded-full bg-indigo-600 px-5 py-2.5 text-white shadow-lg shadow-indigo-950/25 transition hover:bg-indigo-500"
                >
                  Create account
                </Link>
              </>
            )}
          </div>
        </nav>
      </header>

      <main>
        <Suspense fallback={<div role="status" className="px-5 py-12 text-center text-sm text-slate-600">Loading page...</div>}>
          <Routes>
            <Route path="/" element={<EventsPage />} />
            <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
            <Route path="/register" element={user ? <Navigate to="/" replace /> : <RegisterPage />} />
            <Route
              path="/admin/events/:eventId/edit"
              element={
                <AdminRoute>
                  <AdminEventEditPage />
                </AdminRoute>
              }
            />
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <BookingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </main>
      <footer className="border-t border-slate-200 bg-slate-100">
        <div className="mx-auto max-w-7xl px-5 py-6 text-sm text-slate-500 sm:px-8">
          Every celebration, one destination.
        </div>
      </footer>
    </div>
  );
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <SiteLayout />
      </AuthProvider>
    </BrowserRouter>
  );
}
