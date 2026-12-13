import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { getApiError } from '../services/api.js';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');

    if (form.password !== form.confirmPassword) {
      setError('Your passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
      });
      navigate('/', { replace: true });
    } catch (requestError) {
      setError(getApiError(requestError, 'Unable to create your account.'));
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
      <div className="grid overflow-hidden rounded-3xl border border-slate-200 bg-slate-100 shadow-xl shadow-black/30 md:min-h-[640px] md:grid-cols-2">
        <aside className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-800 to-amber-700 px-10 py-12 text-white md:flex md:flex-col md:justify-between lg:px-14">
          <div aria-hidden="true" className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-indigo-500/20 blur-3xl" />
          <div aria-hidden="true" className="absolute -bottom-28 -left-20 h-80 w-80 rounded-full bg-amber-400/10 blur-3xl" />
          <Link to="/" className="relative flex w-fit items-center gap-3" aria-label="Festo home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-slate-100 text-sm font-bold text-indigo-700">F</span>
            <span className="text-lg font-bold tracking-tight">Festo</span>
          </Link>

          <div className="relative py-12">
            <p className="text-xs font-semibold uppercase tracking-[0.22em] text-amber-200">A calendar full of possibilities</p>
            <h1 className="mt-5 max-w-md text-4xl font-bold leading-tight tracking-tight lg:text-5xl">
              Your next favourite memory starts here.
            </h1>
            <p className="mt-5 max-w-md leading-7 text-amber-100/75">
              Create an account to find events, book tickets, and keep your plans together.
            </p>
            <div className="mt-9 grid grid-cols-2 gap-3">
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-2xl font-bold text-white">Discover</p>
                <p className="mt-1 text-sm text-amber-100/65">Events near you</p>
              </div>
              <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                <p className="text-2xl font-bold text-white">Book</p>
                <p className="mt-1 text-sm text-amber-100/65">Your next night out</p>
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

            <p className="text-sm font-semibold text-indigo-600">Join Festo</p>
            <h2 className="mt-2 text-3xl font-bold tracking-tight text-slate-950">Create your account</h2>
            <p className="mt-3 text-sm leading-6 text-slate-600">It only takes a moment to get started.</p>

            {error && (
              <div role="alert" className="mt-6 flex gap-3 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3">
                <span aria-hidden="true" className="mt-0.5 text-rose-600">!</span>
                <p className="text-sm leading-6 text-rose-800">{error}</p>
              </div>
            )}

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <label htmlFor="register-name" className="form-label">
                Full name
                <input
                  id="register-name"
                  type="text"
                  required
                  minLength={2}
                  autoComplete="name"
                  placeholder="Your name"
                  value={form.name}
                  onChange={updateField('name')}
                  className="form-input"
                />
              </label>

              <label htmlFor="register-email" className="form-label">
                Email address
                <input
                  id="register-email"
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

              <label htmlFor="register-password" className="form-label">
                Password
                <div className="relative">
                  <input
                    id="register-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={6}
                    autoComplete="new-password"
                    placeholder="At least 6 characters"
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
                <span className="text-xs font-normal text-slate-500">Use at least 6 characters.</span>
              </label>

              <label htmlFor="register-confirm-password" className="form-label">
                Confirm password
                <input
                  id="register-confirm-password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete="new-password"
                  placeholder="Enter your password again"
                  value={form.confirmPassword}
                  onChange={updateField('confirmPassword')}
                  className="form-input"
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="form-submit !mt-6 inline-flex items-center justify-center gap-2 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-indigo-800/50"
              >
                {submitting && (
                  <span aria-hidden="true" className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {submitting ? 'Creating account...' : 'Create account'}
              </button>
            </form>

            <p className="mt-6 text-center text-sm text-slate-600">
              Already have an account?{' '}
              <Link to="/login" className="font-semibold text-indigo-700 hover:text-indigo-800">
                Sign in
              </Link>
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
