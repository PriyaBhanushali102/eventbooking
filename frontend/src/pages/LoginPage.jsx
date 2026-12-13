import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiError } from '../services/api.js';

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await login(form);
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to sign in.'));
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = (field) => (event) => {
    setError('');
    setForm((current) => ({ ...current, [field]: event.target.value }));
  };

  return (
    <section className="relative mx-auto max-w-6xl px-5 py-10 sm:px-8 sm:py-14">
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-xl shadow-black/30 md:min-h-[590px] md:grid-cols-2">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-amber-700 px-10 py-12 text-white md:flex md:flex-col md:justify-between lg:px-14">
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
          <Link to="/" className="relative flex w-fit items-center gap-3" aria-label="Festo home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-sm font-bold text-indigo-700">F</span>
            <span className="text-lg font-bold tracking-tight">Festo</span>
          </Link>

          <div className="relative py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">Your plans, all in one place</p>
            <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
              Make room for a great night out.
            </h1>
            <p className="mt-5 max-w-md leading-7 text-amber-100/75">
              Sign in to book tickets, keep track of your plans, and discover what&apos;s happening next.
            </p>
            <div className="mt-9 flex items-center gap-3 rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur">
              <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-400/15 text-sm font-bold text-amber-200">F</span>
              <div>
                <p className="font-semibold">Find your next experience</p>
                <p className="mt-1 text-sm text-amber-100/65">From local favourites to big nights out.</p>
              </div>
            </div>
          </div>

          <p className="relative text-xs text-amber-100/60">Good times are on the calendar.</p>
        </aside>

        <div className="flex items-center px-6 py-10 sm:px-10 sm:py-12 lg:px-14">
          <div className="mx-auto w-full max-w-md">
            <div className="mb-8 md:hidden">
              <Link to="/" className="inline-flex items-center gap-3" aria-label="Festo home">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-sm font-bold text-white">F</span>
                <span className="text-lg font-bold tracking-tight text-slate-900">Festo</span>
              </Link>
            </div>

            <p className="text-sm font-semibold text-indigo-600">Welcome back</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Sign in to Festo</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">Use your account details to continue to your events.</p>

            {error && (
              <div role="alert" className="mt-6 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                <span aria-hidden="true" className="mt-0.5 text-rose-600">!</span>
                <p className="text-sm leading-6 text-rose-800">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-5">
              <label htmlFor="login-email" className="form-label">
                Email address
                <input
                  id="login-email"
                  type="email"
                  required
                  autoComplete="email"
                  autoCapitalize="none"
                  placeholder="you@example.com"
                  value={form.email}
                  onChange={updateField('email')}
                  className="form-input"
                />
              </label>

              <label htmlFor="login-password" className="form-label">
                Password
                <div className="relative">
                  <input
                    id="login-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    autoComplete="current-password"
                    placeholder="Enter your password"
                    value={form.password}
                    onChange={updateField('password')}
                    className="form-input pr-16"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((visible) => !visible)}
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-3 my-auto h-fit rounded px-2 py-1 text-xs font-semibold text-slate-500 hover:bg-slate-200 hover:text-indigo-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
                  >
                    {showPassword ? 'Hide' : 'Show'}
                  </button>
                </div>
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="form-submit inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50"
              >
                {submitting && (
                  <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {submitting ? 'Signing in...' : 'Sign in'}
              </button>
            </form>

            <p className="mt-7 text-center text-sm text-slate-600">
              New to Festo?{' '}
              <Link to="/register" className="font-semibold text-indigo-700 hover:text-indigo-800">
                Create an account
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
